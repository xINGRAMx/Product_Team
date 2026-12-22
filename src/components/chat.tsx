import { carryOn } from "@/app/actions";
import type { Snapshot } from "@/team/team";
import { Button } from "./button";
import { Composer } from "./composer";
import { MessageList } from "./message-list";
import { QuestionCard } from "./question-card";
import { RepoCard } from "./repo-card";
import { RichText } from "./rich-text";

const problems: Record<NonNullable<Snapshot["problem"]>, string> = {
  "signed-out":
    "Claude Code isn’t signed in on this computer. Open a terminal, run “claude”, sign in with your Claude subscription, then continue.",
  "not-subscription":
    "Claude Code is set up with an API key, which bills per use, so the team didn’t start. Open a terminal, run “claude”, type /login, choose your Claude subscription, then continue.",
  limit: "Your Claude plan’s limit is reached. The team kept its place.",
  cap: "The team reached the size cap for one run. Continue if you want it to keep working on this.",
  stopped: "You stopped the team. It kept its place.",
  closed: "The app was closed while there was still work to do.",
  failed:
    "Something went wrong, and the team stopped. The terminal where the app runs shows the details. You can try again.",
};

export function Chat({ team }: { team: Snapshot }) {
  const { messages, working, problem, resetsAt } = team;
  return (
    <section
      aria-labelledby="chat-title"
      className="flex min-w-0 flex-col gap-3.5 border-line bg-void/55 px-6 py-5 lg:min-h-0 lg:border-r"
    >
      <h2 id="chat-title" className="font-display font-semibold text-lg">
        Chat with the PM
      </h2>
      <MessageList count={messages.length + team.questions.length}>
        {messages.length === 0 && (
          <p className="text-soft">
            What do you want to build? Tell the PM in a sentence or two.
          </p>
        )}
        {messages.map((message) => (
          <div
            key={message.id}
            className={
              message.author === "user"
                ? "max-w-[88%] self-end rounded-[14px] rounded-br-sm bg-[#12384a] px-3.5 py-2.5"
                : "max-w-[94%] self-start rounded-[14px] rounded-bl-sm border border-line bg-panel px-3.5 py-2.5"
            }
          >
            <p className="mb-0.5 text-[13px] text-muted">
              {message.author === "user" ? "You" : "PM"}
            </p>
            <RichText>{message.text}</RichText>
          </div>
        ))}
        {team.needsRepo && <RepoCard />}
        {team.questions.map((question) => (
          <QuestionCard key={question.id} question={question} />
        ))}
        {working && (
          <p role="status" className="text-active">
            {working === "pm"
              ? "The PM is thinking…"
              : "The Researcher is working…"}
          </p>
        )}
        {problem && (
          <form
            action={carryOn}
            className="flex flex-col items-start gap-2.5 rounded-[14px] border border-active bg-active/5 p-4"
          >
            <p>
              {problems[problem]}
              {problem === "limit" &&
                (resetsAt
                  ? ` The limit resets at ${resetsAt.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}. Continue after that.`
                  : " Continue after it resets.")}
            </p>
            <Button type="submit" bright>
              Continue
            </Button>
          </form>
        )}
      </MessageList>
      <Composer />
    </section>
  );
}
