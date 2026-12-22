import { createSdkMcpServer, tool } from "@anthropic-ai/claude-agent-sdk";
import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import type { AppDatabase } from "@/db/client";
import { decisions, products, questions, tasks, teamState } from "@/db/schema";
import { pmToolServer, type pmTools } from "@/guard/policy";
import { addToInbox } from "./store";

const reply = (text: string) => ({
  content: [{ type: "text" as const, text }],
});

// Checks each name against the list of tools that the guard lets through.
type PmTool = (typeof pmTools)[number];

/** What the PM can do in the app. Each tool only writes to the database. */
export function createPmTools(db: AppDatabase, productId: number) {
  const tools = [
    tool(
      "set_goal" satisfies PmTool,
      "Set the short name of the current goal, shown at the top of the screen.",
      { goal: z.string().min(1).max(80) },
      async ({ goal }) => {
        db.update(products)
          .set({ goal })
          .where(eq(products.id, productId))
          .run();
        return reply("Saved.");
      },
    ),
    tool(
      "ask_user" satisfies PmTool,
      "Ask the user one key question on a card. The answer arrives later as a new message.",
      {
        question: z.string().min(1).max(200),
        options: z
          .array(
            z.object({
              label: z.string().min(1).max(60),
              note: z
                .string()
                .max(120)
                .describe("The main gain or cost of this option"),
            }),
          )
          .min(2)
          .max(4),
        recommended: z
          .number()
          .int()
          .min(0)
          .max(3)
          .describe("Position of the option you recommend, counted from 0"),
      },
      async (input) => {
        if (input.recommended >= input.options.length) {
          return reply("Not asked: `recommended` is not one of the options.");
        }
        const { id } = db
          .insert(questions)
          .values({ ...input, productId })
          .returning({ id: questions.id })
          .get();
        return reply(
          `Asked as question ${id}. Carry on with work that doesn't depend on it, or end your turn.`,
        );
      },
    ),
    tool(
      "close_question" satisfies PmTool,
      "Close an open question that the user already answered in chat.",
      { question_id: z.number().int(), answer: z.string().min(1).max(300) },
      async ({ question_id, answer }) => {
        const { changes } = db
          .update(questions)
          .set({ answer })
          .where(
            and(
              eq(questions.id, question_id),
              eq(questions.productId, productId),
              isNull(questions.answer),
            ),
          )
          .run();
        return reply(changes ? "Closed." : "There is no such open question.");
      },
    ),
    tool(
      "create_task" satisfies PmTool,
      "Give a specialist a task. It starts after your turn, and the result arrives later as a new message.",
      {
        agent: z.enum(["researcher"]),
        title: z.string().min(1).max(60),
        brief: z.string().min(1).max(4000),
      },
      async (input) => {
        db.insert(tasks)
          .values({ ...input, productId })
          .run();
        return reply("Created. The result will reach you as a new message.");
      },
    ),
    tool(
      "record_decision" satisfies PmTool,
      "Record a smaller decision you made alone, so the user can see it.",
      {
        problem: z.string().min(1).max(200),
        decision: z.string().min(1).max(200),
        reason: z.string().min(1).max(300),
      },
      async (input) => {
        db.insert(decisions)
          .values({ ...input, productId })
          .run();
        return reply("Recorded.");
      },
    ),
    tool(
      "start_new_product" satisfies PmTool,
      "Leave this product and start another one. The app then asks the user for its repo.",
      {
        goal: z.string().min(1).max(2000).describe("What the user wants"),
      },
      async ({ goal }) => {
        db.update(teamState).set({ productId: null }).run();
        addToInbox(db, `The user wants to start a new product: ${goal}`);
        return reply(
          "Done. End your turn now. The app asks the user for the new repo.",
        );
      },
    ),
  ];

  return createSdkMcpServer({
    name: pmToolServer,
    tools,
    // Otherwise the PM would have to search for its own tools first.
    alwaysLoad: true,
  });
}
