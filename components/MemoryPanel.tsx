"use client";

import { useCallback, useEffect, useState } from "react";
import { Decision } from "@/lib/types";
import { useI18n } from "@/lib/i18n-context";

const OUTCOME_STYLE: Record<string, string> = {
  confirmed: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200",
  sold_out: "bg-zinc-200 text-zinc-700 dark:bg-zinc-700 dark:text-zinc-200",
  rejected: "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200",
  expired: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
  error: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
};

export default function MemoryPanel() {
  const { t } = useI18n();
  const [decisions, setDecisions] = useState<Decision[] | null>(null);

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/decisions", { cache: "no-store" });
      if (!r.ok) return;
      const data = await r.json();
      setDecisions(data.decisions);
    } catch {
      /* ignore transient errors */
    }
  }, []);

  useEffect(() => {
    // load() は非同期(最初に await fetch)なので setState はエフェクト実行後の別ティックで起きる。
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    const id = setInterval(load, 4000);
    return () => clearInterval(id);
  }, [load]);

  return (
    <div className="rounded-2xl border border-zinc-300 dark:border-zinc-700 p-5 bg-white dark:bg-zinc-900">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs uppercase tracking-wide text-zinc-500 font-semibold">
          {t.memoryHeading}
        </span>
        <span className="text-[10px] text-zinc-400">{t.decisionsTableLabel}</span>
      </div>

      {decisions === null && <div className="text-sm text-zinc-500">{t.loading}</div>}
      {decisions?.length === 0 && (
        <div className="text-sm text-zinc-500">{t.noDecisions}</div>
      )}

      <ul className="space-y-2 max-h-96 overflow-y-auto">
        {decisions?.map((d) => (
          <li key={d.id} className="text-sm border-b border-zinc-100 dark:border-zinc-800 pb-2">
            <div className="flex items-center gap-2 mb-1">
              <span
                className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                  OUTCOME_STYLE[d.outcome] ?? "bg-zinc-100 text-zinc-700"
                }`}
              >
                {t.outcome[d.outcome] ?? d.outcome}
              </span>
              {d.has_embedding && (
                <span className="text-[10px] text-zinc-400" title={t.embeddedTooltip}>
                  🔎 {t.embeddedTag}
                </span>
              )}
              <span className="text-[10px] text-zinc-400 ml-auto">
                {new Date(d.created_at).toLocaleTimeString()}
              </span>
            </div>
            <div className="text-zinc-700 dark:text-zinc-300">{d.justification}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}
