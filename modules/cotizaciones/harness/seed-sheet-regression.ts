import { readFileSync } from "node:fs";
import { createHash, randomUUID } from "node:crypto";
import { Pool } from "pg";
import { createIntake } from "../src/server/intake.js";
import { readState } from "../src/server/db.js";
const connection = process.env.TEST_DATABASE_URL;
if (!connection || new URL(connection).pathname !== "/hpi_quotes_test")
  throw Error("Sólo hpi_quotes_test");
const pool = new Pool({ connectionString: connection, max: 1 });
try {
  const actor = "fixture-sheet-11";
  const bytes = readFileSync("/evidence/fixtures/quote-sheets.xlsx");
  const manifest = JSON.parse(
    readFileSync("/evidence/fixtures/quote-sheets-manifest.json", "utf8"),
  );
  if (createHash("sha256").update(bytes).digest("hex") !== manifest.sha256)
    throw Error("Hash del fixture no coincide");
  const old = (
    await pool.query(
      "SELECT id,status,sha256 FROM intake_sources WHERE actor=$1 AND workspace='work'",
      [actor],
    )
  ).rows;
  if (old.length) {
    if (old.length !== 1 || old[0].sha256 !== manifest.sha256)
      throw Error("No reemplazar el fixture existente");
    console.log(JSON.stringify(old[0]));
  } else {
    const { state } = await readState(pool, "work");
    const ot = state.ots.find((o) => o.code === "OT-ING");
    const request = state.requests.find((r) => r.otId === ot?.id);
    if (!ot || !request) throw Error("Falta contexto sintético OT-ING");
    const result = await createIntake(pool, {
      space: "work",
      actor,
      title: "Procedencia XLSX · dos hojas",
      filename: manifest.filename,
      mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      bytes,
      context: {
        purpose: "quote",
        otId: ot.id,
        requestId: request.id,
        language: "es",
        originChannel: "email",
      },
      key: randomUUID(),
    });
    console.log(
      JSON.stringify({ id: result.id, status: result.status, synthetic: true }),
    );
  }
} finally {
  await pool.end();
}
