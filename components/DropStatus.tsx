"use client";

import { useCallback, useEffect, useState } from "react";

type Inventory = { id: string; name: string; dropName: string | null; stock: string | number };

export default function DropStatus() {
  const [inv, setInv] = useState<Inventory | null>(null);

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/inventory", { cache: "no-store" });
      if (!r.ok) return;
      setInv(await r.json());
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

  const stock = inv ? Number(inv.stock) : null;

  return (
    <div className="rounded-2xl border border-zinc-300 dark:border-zinc-700 p-5 bg-white dark:bg-zinc-900">
      <div className="text-xs uppercase tracking-wide text-zinc-500 mb-1">
        {inv?.dropName ?? "Limited drop"}
      </div>
      <div className="text-lg font-semibold mb-3">{inv?.name ?? "—"}</div>
      <div className="flex items-baseline gap-2">
        <span className="font-mono text-4xl font-bold tabular-nums">
          {stock !== null ? String(stock).padStart(3, "0") : "—"}
        </span>
        <span className="text-sm text-zinc-500">in stock</span>
      </div>
      <p className="mt-3 text-xs text-zinc-500">
        Purchases are made only by the agent, after a human approves each one — not from this
        page.
      </p>
    </div>
  );
}
