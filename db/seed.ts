import dotenv from "dotenv";
import { createPool } from "./connect";

dotenv.config({ path: ".env.local" });
dotenv.config();

/** デモ用の限定ドロップ商品を1件だけ投入する。 */
async function main() {
  const pool = createPool();
  const client = await pool.connect();
  try {
    const existing = await client.query("SELECT id FROM products LIMIT 1");
    if (existing.rows.length > 0) {
      console.log("product already seeded:", existing.rows[0].id);
      return;
    }
    const product = await client.query(
      `INSERT INTO products (name, drop_name) VALUES ($1, $2) RETURNING id`,
      ["限定スニーカー", "wallet-memory drop #1"],
    );
    const productId = product.rows[0].id as string;
    await client.query(
      `INSERT INTO inventory (product_id, stock) VALUES ($1, $2)`,
      [productId, 20],
    );
    console.log("seeded product:", productId);
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
