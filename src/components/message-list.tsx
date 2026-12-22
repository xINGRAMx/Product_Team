"use client";

import { type ReactNode, useEffect, useRef } from "react";

/** Scrolls to the newest item whenever one is added. */
export function MessageList({
  count,
  children,
}: {
  count: number;
  children: ReactNode;
}) {
  const list = useRef<HTMLDivElement>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new item is the reason to scroll
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [count]);
  return (
    <div
      ref={list}
      className="flex min-h-0 flex-1 flex-col gap-3.5 max-lg:max-h-[70vh] overflow-y-auto"
    >
      {children}
    </div>
  );
}
