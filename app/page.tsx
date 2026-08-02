import DropStatus from "@/components/DropStatus";
import ApprovalQueue from "@/components/ApprovalQueue";
import MemoryPanel from "@/components/MemoryPanel";

export default function Home() {
  return (
    <main className="min-h-screen p-6 sm:p-10 max-w-5xl mx-auto space-y-8">
      <header>
        <h1 className="text-2xl font-bold">wallet-memory</h1>
        <p className="text-sm text-zinc-500">
          A wallet-holding purchase agent that remembers its decisions in CockroachDB.
        </p>
      </header>

      <section className="grid gap-6 md:grid-cols-2">
        <div className="space-y-2">
          <h2 className="text-xs uppercase tracking-wide text-zinc-500 font-semibold">
            Drop status
          </h2>
          <DropStatus />
        </div>
        <div className="space-y-2">
          <h2 className="text-xs uppercase tracking-wide text-zinc-500 font-semibold">
            Pending approvals
          </h2>
          <ApprovalQueue />
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-xs uppercase tracking-wide text-zinc-500 font-semibold">
          Recent decisions
        </h2>
        <MemoryPanel />
      </section>
    </main>
  );
}
