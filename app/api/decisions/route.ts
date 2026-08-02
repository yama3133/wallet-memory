import { NextResponse } from "next/server";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

/** GET /api/decisions → CockroachDBのdecisionsテーブルから直近の判断を新しい順に返す(記憶パネル用)。 */
export async function GET() {
  const result = await query(
    `SELECT id, product_id, order_id, outcome, justification, created_at,
            (embedding IS NOT NULL) AS has_embedding
     FROM decisions
     ORDER BY created_at DESC
     LIMIT 20`,
  );
  return NextResponse.json({ decisions: result.rows });
}
