import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { Pool } from "pg";
import { createIntake, migrateIntake } from "../src/server/intake.js";
import { readState } from "../src/server/db.js";
const url = process.env.DATABASE_URL;
if (!url || new URL(url).pathname !== "/hpi_quotes_test")
  throw Error("Sólo base desechable hpi_quotes_test");
const pool = new Pool({ connectionString: url, max: 2 });
await migrateIntake(pool);
const { state } = await readState(pool, "work");
// Las fuentes pendientes del test de API son explícitamente sintéticas y no se eliminan.
const pending = (
  await pool.query(
    "UPDATE intake_sources SET status='cancelled',stage='cancelled' WHERE status='queued' RETURNING id",
  )
).rows;
const context = {
  purpose: "quote",
  otId: state.ots[0].id,
  requestId: state.requests[0].id,
  language: "es",
};
const formats = [
  ["quote.txt", "text/plain"],
  ["quote-native.pdf", "application/pdf"],
  ["quote-scanned.pdf", "application/pdf"],
  ["quote.png", "image/png"],
  ["voice.wav", "audio/wav"],
  ["quote-500.csv", "text/csv"],
];
const jobs = [];
for (const [filename, mime] of formats) {
  const source = await createIntake(pool, {
    space: "work",
    actor: "fixture-engine-smoke",
    title: `Prueba sintética: ${filename}`,
    filename,
    mime,
    bytes: readFileSync("/evidence/fixtures/" + filename),
    context,
    key: randomUUID(),
  });
  jobs.push({ id: source.id, filename });
}
console.log(
  JSON.stringify(
    {
      synthetic: true,
      cancelledApiFixtures: pending.map((row) => row.id),
      jobs,
    },
    null,
    2,
  ),
);
await pool.end();
