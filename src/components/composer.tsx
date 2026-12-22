"use client";

import { type KeyboardEvent, useRef } from "react";
import { useFormStatus } from "react-dom";
import { sendMessage } from "@/app/actions";
import { Button } from "./button";

export function Composer() {
  const form = useRef<HTMLFormElement>(null);

  function sendOnEnter(event: KeyboardEvent) {
    if (event.key !== "Enter" || event.shiftKey) return;
    if (event.nativeEvent.isComposing) return;
    event.preventDefault();
    form.current?.requestSubmit();
  }

  return (
    <form ref={form} action={sendMessage} className="flex items-end gap-2">
      <textarea
        name="text"
        aria-label="Message"
        placeholder="Message the PM"
        required
        maxLength={10_000}
        rows={1}
        onKeyDown={sendOnEnter}
        className="field-sizing-content max-h-40 min-h-11 min-w-0 flex-1 resize-none rounded-[10px] border border-control bg-field px-3.5 py-2.5 text-base leading-snug placeholder:text-muted"
      />
      <SendButton />
    </form>
  );
}

function SendButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="font-semibold">
      Send
    </Button>
  );
}
