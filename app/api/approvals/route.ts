import { NextResponse } from "next/server";
import { ScanCommand } from "@aws-sdk/lib-dynamodb";
import { ddb, TABLES } from "@/lib/aws";
import { Approval } from "@/lib/types";

export const dynamic = "force-dynamic";

/** GET /api/approvals → status=PENDING の一覧(承認待ちポーリング用)。 */
export async function GET() {
  try {
    const r = await ddb().send(
      new ScanCommand({
        TableName: TABLES.approvals,
        FilterExpression: "#s = :p",
        ExpressionAttributeNames: { "#s": "status" },
        ExpressionAttributeValues: { ":p": "PENDING" },
      }),
    );
    // status=PENDINGのままでも、expires_atを過ぎたものは(agent側のTTL監視プロセスが
    // 既に終了していて)誰にも遷移させてもらえず取り残されているだけなので、表示からは除外する。
    const now = Date.now() / 1000;
    const items = ((r.Items ?? []) as Approval[]).filter((a) => Number(a.expires_at) > now);
    items.sort((a, b) => Number(b.created_at) - Number(a.created_at));
    return NextResponse.json({ approvals: items });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
