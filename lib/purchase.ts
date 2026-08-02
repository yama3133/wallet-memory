import { withConnection } from "./db";

// CockroachDB の直列化エラー(SERIALIZATION_FAILURE)。トランザクション競合はコミット時にこのコードで弾かれる。
// 参考: https://www.cockroachlabs.com/docs/stable/transaction-retry-error-reference
const SERIALIZATION_FAILURE = "40001";

function isSerializationFailure(e: unknown): boolean {
  const code = (e as { code?: string } | null)?.code;
  return code === SERIALIZATION_FAILURE;
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

export type PurchaseResult =
  | { status: "confirmed"; orderId: string; attempts: number }
  | { status: "sold_out"; attempts: number };

/**
 * 在庫チェック+減算+注文作成を1トランザクションで実行する。
 *
 * dsql-drop-app の lib/purchase.ts と同じ設計(OCC競合は指数バックオフ+ジッタでリトライ、
 * 在庫0による sold_out は競合ではなく確定状態なのでリトライしない = 売り越さない)。
 */
export async function purchase(
  productId: string,
  userRef: string,
  region: string | null,
  maxAttempts = 6,
): Promise<PurchaseResult> {
  let attempt = 0;

  for (;;) {
    attempt++;
    try {
      return await withConnection(async (client) => {
        await client.query("BEGIN");
        try {
          const upd = await client.query(
            "UPDATE inventory SET stock = stock - 1 WHERE product_id = $1 AND stock > 0",
            [productId],
          );
          if (upd.rowCount === 0) {
            await client.query("ROLLBACK");
            return { status: "sold_out", attempts: attempt } as const;
          }
          const order = await client.query(
            `INSERT INTO orders (product_id, user_ref, status, region)
             VALUES ($1, $2, 'confirmed', $3) RETURNING id`,
            [productId, userRef, region],
          );
          // 競合はこの COMMIT で 40001 として顕在化する。
          await client.query("COMMIT");
          return {
            status: "confirmed",
            orderId: order.rows[0].id as string,
            attempts: attempt,
          } as const;
        } catch (e) {
          try {
            await client.query("ROLLBACK");
          } catch {
            // コミット失敗後の ROLLBACK は no-op になりうる。無視。
          }
          throw e;
        }
      });
    } catch (e) {
      if (isSerializationFailure(e) && attempt < maxAttempts) {
        const base = Math.min(2 ** (attempt - 1) * 10, 500);
        await sleep(base / 2 + Math.random() * (base / 2));
        continue;
      }
      throw e;
    }
  }
}
