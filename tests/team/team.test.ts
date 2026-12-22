import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { type AppDatabase, openDatabase } from "@/db/client";
import { questions, tasks } from "@/db/schema";
import { AgentError, type AgentRun } from "@/guard/run-agent";
import { getProduct, getState } from "@/team/store";
import { createTeam, runCap } from "@/team/team";

const repo = "https://github.com/you/habits";

let db: AppDatabase;
beforeEach(() => {
  db = openDatabase(":memory:");
});
afterEach(() => {
  db.$client.close();
});

type Reply = string | Error | ((run: AgentRun) => void | Promise<void>);

/** A team whose agents give these replies, one for each run. */
function teamWith(...replies: Reply[]) {
  const runs: AgentRun[] = [];
  const download = vi.fn(async () => {});
  const team = createTeam(db, {
    download,
    run: async (run) => {
      runs.push(run);
      const reply = replies.shift();
      if (reply === undefined) throw new Error("Unexpected run");
      if (reply instanceof Error) throw reply;
      if (typeof reply === "function") await reply(run);
      return {
        text: typeof reply === "string" ? reply : "",
        session: "session-1",
        size: 0.5,
      };
    },
  });
  return { team, runs, download };
}

const addTask = () => {
  db.insert(tasks)
    .values({
      productId: 1,
      agent: "researcher",
      title: "Find rivals",
      brief: "Who else does this?",
    })
    .run();
};

test("a new product waits for its repo before any agent runs", async () => {
  const { team, runs, download } = teamWith("Hello");
  await team.sendMessage("Build a habit tracker");
  expect(team.snapshot()).toMatchObject({ needsRepo: true, working: null });
  expect(runs).toEqual([]);

  expect(await team.chooseRepo("nonsense")).toMatch(/GitHub repo address/);
  expect(runs).toEqual([]);

  expect(await team.chooseRepo(repo)).toBeNull();
  await team.idle();
  expect(download).toHaveBeenCalled();
  expect(runs).toHaveLength(1);
  expect(runs[0]).toMatchObject({ role: "pm", cap: runCap });
  expect(runs[0]?.message).toContain("Build a habit tracker");
  expect(team.snapshot()).toMatchObject({
    needsRepo: false,
    problem: null,
    messages: [{ author: "user" }, { author: "pm", text: "Hello" }],
  });
});

test("a repo sent as a chat message counts as the answer", async () => {
  const { team, runs } = teamWith("Hello");
  await team.sendMessage("Build a habit tracker");
  await team.sendMessage(repo);
  await team.idle();
  expect(runs).toHaveLength(1);
});

test("a repo that can't be downloaded starts nothing", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const { team, runs, download } = teamWith();
  download.mockRejectedValue(new Error("not found"));
  await team.sendMessage("Build a habit tracker");
  expect(await team.chooseRepo(repo)).toMatch(/couldn't be downloaded/);
  expect(team.snapshot().needsRepo).toBe(true);
  expect(runs).toEqual([]);
});

test("the Researcher does a task and the PM gets the report", async () => {
  const { team, runs } = teamWith(addTask, "Three rivals.", "Here's my view.");
  await team.sendMessage("Build a habit tracker");
  await team.chooseRepo(repo);
  await team.idle();

  expect(runs.map((run) => run.role)).toEqual(["pm", "researcher", "pm"]);
  expect(runs.map((run) => run.cap)).toEqual([2, 1.5, 1]);
  expect(runs[2]).toMatchObject({ session: "session-1" });
  expect(runs[2]?.message).toContain("Three rivals.");
  expect(team.snapshot()).toMatchObject({
    tasks: [{ status: "done", result: "Three rivals." }],
    usedShare: 0.75,
  });
});

test("an answer closes the question and reaches the PM once", async () => {
  const { team, runs } = teamWith("Asked.", "Thanks.");
  await team.sendMessage("Build a habit tracker");
  await team.chooseRepo(repo);
  await team.idle();
  db.insert(questions)
    .values({
      productId: 1,
      question: "Who is it for?",
      options: [
        { label: "Teams", note: "" },
        { label: "Everyone", note: "" },
      ],
      recommended: 0,
    })
    .run();

  team.answerQuestion(1, "Teams");
  team.answerQuestion(1, "Everyone");
  await team.idle();
  expect(runs).toHaveLength(2);
  expect(runs[1]?.message).toContain("Teams");
  expect(team.snapshot().questions).toEqual([]);
});

test("a problem pauses the team, and continuing repeats the lost step", async () => {
  const resetsAt = new Date("2027-01-01T10:00:00Z");
  const { team, runs } = teamWith(
    addTask,
    new AgentError("limit", "Limit", 0.1, resetsAt),
    "Three rivals.",
    "Done.",
  );
  await team.sendMessage("Build a habit tracker");
  await team.chooseRepo(repo);
  await team.idle();
  expect(runs).toHaveLength(2);
  expect(team.snapshot()).toMatchObject({
    problem: "limit",
    resetsAt,
    tasks: [{ status: "next" }],
  });

  team.carryOn();
  await team.idle();
  expect(runs).toHaveLength(4);
  expect(team.snapshot()).toMatchObject({
    problem: null,
    tasks: [{ status: "done" }],
  });
});

test("Stop ends the current agent and starts no other", async () => {
  const { team, runs } = teamWith(({ signal }) => {
    addTask();
    return new Promise((_, reject) => {
      signal?.addEventListener("abort", () => reject(new Error("aborted")));
    });
  });
  await team.sendMessage("Build a habit tracker");
  await team.chooseRepo(repo);
  expect(team.snapshot().working).toBe("pm");
  team.stop();
  await team.idle();
  expect(runs).toHaveLength(1);
  expect(team.snapshot()).toMatchObject({ problem: "stopped", working: null });
});

test("a lost PM conversation is replaced by one that knows the past", async () => {
  const { team, runs } = teamWith(
    "Hello",
    new AgentError("lost-session", "No conversation found"),
    "Back again.",
  );
  await team.sendMessage("Build a habit tracker");
  await team.chooseRepo(repo);
  await team.idle();
  await team.sendMessage("Any news?");
  await team.idle();
  expect(runs[1]?.session).toBe("session-1");
  expect(runs[2]?.session).toBeNull();
  expect(runs[2]?.message).toContain("Decisions so far");
  expect(team.snapshot().problem).toBeNull();
});

test("work cut off by closing the app waits for the user", async () => {
  const first = teamWith("Hello");
  await first.team.sendMessage("Build a habit tracker");
  await first.team.chooseRepo(repo);
  await first.team.idle();
  addTask();
  db.update(tasks).set({ status: "doing" }).run();

  const { team, runs } = teamWith("Three rivals.", "Done.");
  expect(team.snapshot()).toMatchObject({
    problem: "closed",
    tasks: [{ status: "next" }],
  });
  expect(runs).toEqual([]);
  team.carryOn();
  await team.idle();
  expect(runs).toHaveLength(2);
  expect(getProduct(db, getState(db).productId)).toBeDefined();
});
