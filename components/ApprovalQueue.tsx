"use client";

import { useCallback, useEffect, useState } from "react";
import { Approval } from "@/lib/types";
import { useI18n } from "@/lib/i18n-context";
import ApprovalCard from "./ApprovalCard";

export default function ApprovalQueue() {
  const { t } = useI18n();
  const [approvals, setApprovals] = useState<Approval[] | null>(null);

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/approvals", { cache: "no-store" });
      if (!r.ok) return;
      const data = await r.json();
      setApprovals(data.approvals);
    } catch {
      /* ignore transient errors */
    }
  }, []);

  useEffect(() => {
    // load() は非同期(最初に await fetch)なので setState はエフェクト実行後の別ティックで起きる。
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    const id = setInterval(load, 2000);
    return () => clearInterval(id);
  }, [load]);

  if (approvals === null) {
    return <div className="text-sm text-zinc-500">{t.loading}</div>;
  }

  if (approvals.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-700 p-5 text-sm text-zinc-500">
        {t.noApprovals}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {approvals.map((a) => (
        <ApprovalCard key={a.approval_id} approval={a} onDecide={load} />
      ))}
    </div>
  );
}
