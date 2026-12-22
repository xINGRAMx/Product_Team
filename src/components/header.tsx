import { stopTeam } from "@/app/actions";
import type { Snapshot } from "@/team/team";
import { Button } from "./button";

export function Header({ team }: { team: Snapshot }) {
  const used = Math.round(team.usedShare * 100);
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-line border-b px-6 py-3.5">
      <div>
        <p className="text-[13px] text-muted">
          {team.product
            ? `Current goal · ${team.product.name}`
            : "Current goal"}
        </p>
        <h1 className="font-display font-semibold text-[22px] leading-tight">
          {team.product?.goal ?? "No goal yet"}
        </h1>
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <div
          className="w-[190px]"
          title="How much the team has worked since your last message. At the cap it pauses and asks you."
        >
          <div className="flex justify-between pb-1.5 text-[13px] text-soft">
            <span id="usage-label">Usage this run</span>
            <span>{used}% of cap</span>
          </div>
          <div
            role="progressbar"
            aria-labelledby="usage-label"
            aria-valuenow={used}
            className="h-1 rounded-full bg-line"
          >
            <div
              className="h-1 rounded-full bg-muted"
              style={{ width: `${used}%` }}
            />
          </div>
        </div>
        <form action={stopTeam}>
          <Button type="submit" disabled={!team.working}>
            Stop
          </Button>
        </form>
      </div>
    </header>
  );
}
