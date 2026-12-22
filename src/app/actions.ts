"use server";

import { refresh } from "next/cache";
import { getTeam } from "@/team/current";

const maxLength = 10_000;

export async function sendMessage(form: FormData) {
  const text = String(form.get("text") ?? "").trim();
  if (!text || text.length > maxLength) return;
  await getTeam().sendMessage(text);
  refresh();
}

export async function answerQuestion(id: number, answer: string) {
  if (!Number.isInteger(id) || typeof answer !== "string") return;
  const text = answer.trim();
  if (!text || text.length > maxLength) return;
  getTeam().answerQuestion(id, text);
  refresh();
}

/** Returns what went wrong, or null. */
export async function chooseRepo(_: string | null, form: FormData) {
  const problem = await getTeam().chooseRepo(String(form.get("repo") ?? ""));
  refresh();
  return problem;
}

export async function carryOn() {
  getTeam().carryOn();
  refresh();
}

export async function stopTeam() {
  getTeam().stop();
  refresh();
}
