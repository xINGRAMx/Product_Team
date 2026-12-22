"use client";

import { useTransition } from "react";
import { answerQuestion } from "@/app/actions";
import type { Question } from "@/db/schema";
import { Button } from "./button";

export function QuestionCard({ question }: { question: Question }) {
  const [pending, startTransition] = useTransition();
  const answer = (text: string) =>
    startTransition(() => answerQuestion(question.id, text));

  return (
    <div className="flex flex-col gap-2.5 rounded-[14px] border border-active bg-active/10 p-4">
      <p className="text-[13px] text-active">Key question for you</p>
      <p className="font-semibold text-base leading-snug">
        {question.question}
      </p>
      {question.options.map((option, index) => (
        <button
          key={option.label}
          type="button"
          disabled={pending}
          onClick={() => answer(option.label)}
          className="flex min-h-11 flex-col rounded-[10px] border border-control bg-[#0a1f2b] px-3 py-2 text-left enabled:hover:border-active disabled:cursor-not-allowed disabled:text-muted"
        >
          <span>{option.label}</span>
          <span className="text-[13px] text-soft">
            {index === question.recommended && "PM recommends. "}
            {option.note}
          </span>
        </button>
      ))}
      <form
        action={(form) => answer(String(form.get("answer") ?? ""))}
        className="flex gap-2"
      >
        <input
          name="answer"
          aria-label="Another answer"
          placeholder="Another answer"
          required
          maxLength={1000}
          autoComplete="off"
          className="min-h-11 min-w-0 flex-1 rounded-[10px] border border-control bg-field px-3 placeholder:text-muted"
        />
        <Button type="submit" disabled={pending}>
          Answer
        </Button>
      </form>
    </div>
  );
}
