import { Pool } from "pg";

/**
 * CockroachDB Cloud への接続プールを生成する。
 *
 * Aurora DSQL 版(dsql-drop-app)と違い IAM トークン生成は不要。
 * DATABASE_URL に接続文字列(ユーザー/パスワード/sslmode=verify-full)を1本で渡すだけで済む。
 */
export function createPool() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is required");
  }
  return new Pool({ connectionString });
}
