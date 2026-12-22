"use client";

import { useActionState } from "react";
import { chooseRepo } from "@/app/actions";
import { Button } from "./button";

export function RepoCard() {
  const [problem, action, pending] = useActionState(chooseRepo, null);
  return (
    <form
      action={action}
      className="flex flex-col gap-2.5 rounded-[14px] border border-active bg-active/10 p-4"
    >
      <p className="text-[13px] text-active">Needed before the team starts</p>
      <label htmlFor="repo" className="font-semibold text-base leading-snug">
        Which GitHub repo is this product for?
      </label>
      <p className="text-[13px] text-soft">
        Each product has its own repo. An empty one is fine. The app downloads a
        copy, and the agents can only read it.
      </p>
      <div className="flex gap-2">
        <input
          id="repo"
          name="repo"
          required
          placeholder="https://github.com/you/your-product"
          autoComplete="off"
          aria-describedby={problem ? "repo-problem" : undefined}
          className="min-h-11 min-w-0 flex-1 rounded-[10px] border border-control bg-field px-3 placeholder:text-muted"
        />
        <Button type="submit" bright disabled={pending}>
          {pending ? "Downloading" : "Use repo"}
        </Button>
      </div>
      {problem && (
        <p id="repo-problem" role="alert" className="text-[#ffb4a8]">
          {problem}
        </p>
      )}
    </form>
  );
}
