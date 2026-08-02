import type { PoolClient } from "pg";
import { createPool } from "../db/connect";

// プールは初回利用時に遅延生成する(ビルド時に DATABASE_URL が無い環境でも落ちないように)。
let pool: ReturnType<typeof createPool> | undefined;

function getPool() {
  if (!pool) {
    pool = createPool();
  }
  return pool;
}

/** 単発クエリ。 */
export async function query(sql: string, params: unknown[] = []) {
  return getPool().query(sql, params);
}

/** 複数クエリを1トランザクションで実行したいとき(在庫チェック+減算など)。 */
export async function withConnection<T>(
  fn: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await getPool().connect();
  try {
    return await fn(client);
  } finally {
    client.release();
  }
}
