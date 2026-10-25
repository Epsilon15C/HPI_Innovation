import { Pool } from "pg";
import { controlIntake } from "../src/server/intake.js";
const url = process.env.TEST_DATABASE_URL;
if (!url || new URL(url).pathname != "/hpi_quotes_test")
  throw Error("Sólo hpi_quotes_test");
const pool = new Pool({ connectionString: url, max: 1 }),
  id = process.argv[2],
  action = process.argv[3];
try {
  if (!["retry", "cancel"].includes(action)) throw Error("retry/cancel");
  const source = (
    await pool.query("select id,title,actor from intake_sources where id=$1", [
      id,
    ])
  ).rows[0];
  if (!source?.actor.startsWith("fixture-"))
    throw Error("Sólo fuentes de harness sintéticas");
  const result = await controlIntake(
    pool,
    "work",
    id,
    action,
    "fixture-control",
  );
  console.log(JSON.stringify({ source: source.title, result }));
} finally {
  await pool.end();
}
