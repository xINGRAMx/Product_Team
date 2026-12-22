import type { Task } from "@/db/schema";
import { team } from "@/lib/team";
import { RichText } from "./rich-text";

const statusLabels: Record<Task["status"], string> = {
  doing: "Doing",
  waiting: "Waiting for you",
  next: "Next",
  done: "Done",
};

const agentName = (id: string) =>
  team.find((agent) => agent.id === id)?.name ?? id;

export function Board({ tasks }: { tasks: Task[] }) {
  return (
    <section
      aria-labelledby="board-title"
      className="flex min-w-0 flex-col gap-3.5 border-line bg-void/55 px-6 py-5 max-lg:border-t lg:overflow-y-auto lg:border-l"
    >
      <h2 id="board-title" className="font-display font-semibold text-lg">
        Board
      </h2>
      {tasks.length === 0 ? (
        <p className="text-soft">
          No tasks yet. The PM adds them once you set a goal.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {tasks.map((task) => {
            const active = task.status === "doing" || task.status === "waiting";
            return (
              <li
                key={task.id}
                className={`flex flex-col gap-1 rounded-xl border bg-panel/75 p-3.5 ${active ? "border-active" : "border-line"}`}
              >
                <span
                  className={`text-[13px] ${active ? "text-active" : "text-muted"}`}
                >
                  {statusLabels[task.status]}
                </span>
                <strong className="font-semibold text-[15px]">
                  {task.title}
                </strong>
                <span className="text-[13px] text-soft">
                  {agentName(task.agent)}
                </span>
                {task.result && (
                  <details className="text-[13px]">
                    <summary className="cursor-pointer py-1 text-soft">
                      Read the report
                    </summary>
                    <RichText>{task.result}</RichText>
                  </details>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
