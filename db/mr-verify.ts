import dotenv from "dotenv";
dotenv.config();
import { createPool } from "./connect";

// マルチリージョン設定(SURVIVE REGION FAILURE)が実際にクォーラムを跨いだ
// レプリカ配置になっているかを検証する。CockroachDB Cloudの障害注入機能
// (ccloud cluster disruption)は組織側の権限で無効化されており実演できないため、
// 代わりにこのスクリプトで「設定が正しく反映されている」ことを客観的に示す。
async function main() {
  const pool = createPool();
  const client = await pool.connect();
  try {
    const regions = await client.query(`SHOW REGIONS FROM DATABASE defaultdb`);
    console.log("=== defaultdb regions ===");
    console.table(regions.rows);

    const survival = await client.query(
      `SELECT survival_goal FROM [SHOW DATABASES] WHERE database_name = 'defaultdb'`,
    );
    console.log("=== survival goal ===");
    console.log(survival.rows);

    for (const table of ["products", "inventory", "orders", "decisions"]) {
      const ranges = await client.query(`SHOW RANGES FROM TABLE ${table} WITH DETAILS`);
      const regionSet = new Set<string>();
      for (const row of ranges.rows) {
        for (const loc of row.replica_localities as string[]) {
          const m = /region=([^,]+)/.exec(loc);
          if (m) regionSet.add(m[1]);
        }
      }
      console.log(`${table}: ${ranges.rows.length} range(s), replicated across [${[...regionSet].join(", ")}]`);
    }
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
