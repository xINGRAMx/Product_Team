import { connection } from "next/server";
import { Board } from "@/components/board";
import { Chat } from "@/components/chat";
import { DecisionTable } from "@/components/decision-table";
import { Header } from "@/components/header";
import { LiveUpdates } from "@/components/live-updates";
import { TeamMap } from "@/components/team-map";
import { getTeam } from "@/team/current";

export default async function MainScreen() {
  // Read the database on every request, not once at build time.
  await connection();
  const team = getTeam().snapshot();

  return (
    <div className="flex min-h-screen flex-col bg-[radial-gradient(900px_620px_at_50%_34%,#0d2a3c_0%,#07111c_55%,#04070d_100%)] text-sm lg:h-screen">
      <LiveUpdates />
      <Header team={team} />
      <main className="grid flex-1 lg:min-h-0 lg:grid-cols-[380px_minmax(0,1fr)_270px]">
        <Chat team={team} />
        <div className="flex min-w-0 flex-col gap-4 px-6 py-5 lg:overflow-y-auto">
          <TeamMap />
          <DecisionTable decisions={team.decisions} />
        </div>
        <Board tasks={team.tasks} />
      </main>
    </div>
  );
}
