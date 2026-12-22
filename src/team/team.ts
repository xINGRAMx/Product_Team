import path from "node:path";
import { and, eq, isNull } from "drizzle-orm";
import type { AppDatabase } from "@/db/client";
import { type Product, products, questions, tasks } from "@/db/schema";
import type { RoleId } from "@/guard/policy";
import { AgentError, runAgent } from "@/guard/run-agent";
import { createPmTools } from "./pm-tools";
import { downloadRepo, parseRepo, productsFolder } from "./repo";
import {
  addMessage,
  addToInbox,
  clearInbox,
  getProduct,
  getState,
  listDecisions,
  listInbox,
  listMessages,
  listOpenQuestions,
  listTasks,
  setState,
} from "./store";

/**
 * The most work the team does before it asks the user to continue, in Claude
 * Code's estimate at API list prices. It limits how much of the subscription
 * one request can use. Nothing is billed.
 */
export const runCap = 2;

function folderOf(repo: string) {
  const name = parseRepo(repo)?.folder;
  if (!name) throw new Error(`Not a GitHub repo: ${repo}`);
  return path.join(productsFolder(), name);
}

type Dependencies = {
  run?: typeof runAgent;
  download?: typeof downloadRepo;
};

export type Team = ReturnType<typeof createTeam>;

/** Runs the agents one at a time, for as long as there is work for them. */
export function createTeam(
  db: AppDatabase,
  { run = runAgent, download = downloadRepo }: Dependencies = {},
) {
  let working: { agent: RoleId; controller: AbortController } | undefined;
  let finished: Promise<void> = Promise.resolve();

  // Work that was cut off when the app closed waits until the user continues.
  db.update(tasks)
    .set({ status: "next" })
    .where(eq(tasks.status, "doing"))
    .run();
  if (findWork() && !getState(db).problem) setState(db, { problem: "closed" });

  function findWork() {
    const product = getProduct(db, getState(db).productId);
    if (!product) return undefined;
    const letters = listInbox(db);
    if (letters.length > 0) return { product, letters };
    const task = listTasks(db, product.id).find(
      (item) => item.status === "next" && item.agent === "researcher",
    );
    return task && { product, task };
  }

  type Work = NonNullable<ReturnType<typeof findWork>>;

  function start() {
    if (working || getState(db).problem) return;
    const work = findWork();
    if (!work) return;
    const agent = work.letters ? "pm" : "researcher";
    const controller = new AbortController();
    const { signal } = controller;
    working = { agent, controller };
    finished = doWork(work, signal)
      .then(() => {
        if (signal.aborted) setState(db, { problem: "stopped" });
      })
      .catch((error) => pause(error, signal))
      .then(() => {
        working = undefined;
        start();
      });
  }

  async function doWork({ product, letters, task }: Work, signal: AbortSignal) {
    const folder = folderOf(product.repo);
    // Does nothing unless the copy was removed.
    await download(product.repo, folder);
    const shared = {
      folder,
      cap: Math.max(runCap - getState(db).runSize, 0.01),
      signal,
    };

    if (letters) {
      const text = letters.map((letter) => letter.text).join("\n\n---\n\n");
      const result = await run({
        ...shared,
        role: "pm",
        message: product.pmSession
          ? text
          : `${summarise(product)}\n\n---\n\n${text}`,
        session: product.pmSession,
        teamTools: createPmTools(db, product.id),
      });
      addSize(result.size);
      clearInbox(
        db,
        letters.map((letter) => letter.id),
      );
      db.update(products)
        .set({ pmSession: result.session })
        .where(eq(products.id, product.id))
        .run();
      if (result.text.trim()) addMessage(db, "pm", result.text);
      return;
    }

    const update = (change: Partial<typeof task>) =>
      db.update(tasks).set(change).where(eq(tasks.id, task.id)).run();
    update({ status: "doing" });
    try {
      const result = await run({
        ...shared,
        role: "researcher",
        message: `Goal: ${product.goal ?? "not set yet"}\n\nTask: ${task.title}\n\n${task.brief}`,
      });
      addSize(result.size);
      update({ status: "done", result: result.text });
      addToInbox(
        db,
        `The Researcher finished "${task.title}". Report:\n\n${result.text}`,
      );
    } catch (error) {
      update({ status: "next" });
      throw error;
    }
  }

  function addSize(size: number) {
    setState(db, { runSize: getState(db).runSize + size });
  }

  /** Keeps unfinished work and waits for the user. */
  function pause(error: unknown, signal: AbortSignal) {
    if (signal.aborted) return setState(db, { problem: "stopped" });
    if (!(error instanceof AgentError)) {
      console.error(error);
      return setState(db, { problem: "failed" });
    }
    addSize(error.size);
    if (error.kind === "lost-session") {
      // Claude Code deletes old conversations. Start a new one with a summary.
      db.update(products).set({ pmSession: null }).run();
      return;
    }
    if (error.kind === "failed") console.error(error);
    setState(db, { problem: error.kind, resetsAt: error.resetsAt ?? null });
  }

  function summarise(product: Product) {
    const list = (title: string, lines: string[]) =>
      `${title}:\n${lines.map((line) => `- ${line}`).join("\n") || "- none"}`;
    return [
      `Product repo: ${product.repo}`,
      `Goal: ${product.goal ?? "not set yet"}`,
      list(
        "Decisions so far",
        listDecisions(db, product.id).map(
          (item) => `${item.problem} ${item.decision} (${item.reason})`,
        ),
      ),
      list(
        "Tasks so far",
        listTasks(db, product.id).map(
          (item) => `${item.title} (${item.agent}, ${item.status})`,
        ),
      ),
      list(
        "Open questions",
        listOpenQuestions(db, product.id).map(
          (item) => `Question ${item.id}: ${item.question}`,
        ),
      ),
    ].join("\n\n");
  }

  /** The user is here, so the team may work up to a full cap again. */
  function carryOn() {
    setState(db, { problem: null, resetsAt: null, runSize: 0 });
    start();
  }

  async function chooseRepo(address: string): Promise<string | null> {
    const repo = parseRepo(address);
    if (!repo) {
      return "Enter a GitHub repo address, such as https://github.com/you/your-product.";
    }
    try {
      await download(repo.url, folderOf(repo.url));
    } catch (error) {
      console.error(error);
      return "This repo couldn't be downloaded. Check the address, and that Git on this computer can open it.";
    }
    const product =
      db.select().from(products).where(eq(products.repo, repo.url)).get() ??
      db
        .insert(products)
        .values({ name: repo.name, repo: repo.url })
        .returning()
        .get();
    setState(db, { productId: product.id });
    carryOn();
    return null;
  }

  return {
    chooseRepo,

    async sendMessage(text: string) {
      addMessage(db, "user", text);
      if (getState(db).productId === null && parseRepo(text)) {
        const problem = await chooseRepo(text);
        if (problem) addMessage(db, "pm", problem);
        return;
      }
      addToInbox(db, `The user wrote: ${text}`);
      carryOn();
    },

    answerQuestion(id: number, answer: string) {
      const question = db
        .update(questions)
        .set({ answer })
        .where(and(eq(questions.id, id), isNull(questions.answer)))
        .returning()
        .get();
      if (!question) return;
      addMessage(db, "user", `${question.question}\n\n**${answer}**`);
      addToInbox(
        db,
        `The user answered question ${id}, "${question.question}": ${answer}`,
      );
      carryOn();
    },

    carryOn,

    stop() {
      working?.controller.abort();
    },

    /** Everything the screen shows. */
    snapshot() {
      const state = getState(db);
      const product = getProduct(db, state.productId);
      const messages = listMessages(db);
      return {
        product,
        messages,
        working: working?.agent ?? null,
        needsRepo: !product && messages.length > 0,
        problem: working ? null : state.problem,
        resetsAt: state.resetsAt,
        usedShare: Math.min(state.runSize / runCap, 1),
        tasks: product ? listTasks(db, product.id) : [],
        decisions: product ? listDecisions(db, product.id) : [],
        questions: product ? listOpenQuestions(db, product.id) : [],
      };
    },

    /** Resolves once the team has no more work, for tests. */
    async idle() {
      while (working) await finished;
    },
  };
}

export type Snapshot = ReturnType<Team["snapshot"]>;
