import { Pool } from "pg";
const url = process.env.TEST_DATABASE_URL;
if (!url || new URL(url).pathname != "/hpi_quotes_test")
  throw Error("Sólo hpi_quotes_test");
const pool = new Pool({ connectionString: url, max: 1 }),
  id = process.argv[2];
try {
  for (let n = 0; n < 30; n++) {
    const row = (
      await pool.query(
        "select status,stage,error from intake_sources where id=$1",
        [id],
      )
    ).rows[0];
    if (!row) throw Error("Fuente inexistente");
    if (row.stage === "llm:2/2" || row.status !== "running") {
      console.log(JSON.stringify({ ...row, ready: row.stage === "llm:2/2" }));
      break;
    }
    if (n === 29) console.log(JSON.stringify({ ...row, ready: false }));
    else await new Promise((r) => setTimeout(r, 2000));
  }
} finally {
  await pool.end();
}
