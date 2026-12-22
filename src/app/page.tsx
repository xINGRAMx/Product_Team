import { connection } from "next/server";
import { Board } from "@/components/board";
import { Chat } from "@/components/chat";
import { DecisionTable } from "@/components/decision-table";
import { Header } from "@/components/header";
import { TeamMap } from "@/components/team-map";
import { getDatabase } from "@/db/client";
import { listDecisions, listTasks } from "@/db/queries";

export default async function MainScreen() {
  // Read the database on every request, not once at build time.
  await connection();
  const db = getDatabase();

  return (
    <div className="flex min-h-screen flex-col bg-[radial-gradient(900px_620px_at_50%_34%,#0d2a3c_0%,#07111c_55%,#04070d_100%)] text-sm">
      <Header />
      <main className="grid flex-1 lg:grid-cols-[320px_minmax(0,1fr)_270px]">
        <Chat />
        <div className="flex min-w-0 flex-col gap-4 px-6 py-5 max-lg:order-first">
          <TeamMap />
          <DecisionTable decisions={listDecisions(db)} />
        </div>
        <Board tasks={listTasks(db)} />
      </main>
    </div>
  );
}
