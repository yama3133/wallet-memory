"use client";

import DropStatus from "@/components/DropStatus";
import ApprovalQueue from "@/components/ApprovalQueue";
import MemoryPanel from "@/components/MemoryPanel";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { useI18n } from "@/lib/i18n-context";

export default function Home() {
  const { t } = useI18n();

  return (
    <main className="min-h-screen p-6 sm:p-10 max-w-5xl mx-auto space-y-8">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{t.appTitle}</h1>
          <p className="text-sm text-zinc-500">{t.appSubtitle}</p>
        </div>
        <LanguageSwitcher />
      </header>

      <section className="grid gap-6 md:grid-cols-2">
        <div className="space-y-2">
          <h2 className="text-xs uppercase tracking-wide text-zinc-500 font-semibold">
            {t.dropStatusHeading}
          </h2>
          <DropStatus />
        </div>
        <div className="space-y-2">
          <h2 className="text-xs uppercase tracking-wide text-zinc-500 font-semibold">
            {t.pendingApprovalsHeading}
          </h2>
          <ApprovalQueue />
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-xs uppercase tracking-wide text-zinc-500 font-semibold">
          {t.recentDecisionsHeading}
        </h2>
        <MemoryPanel />
      </section>
    </main>
  );
}
