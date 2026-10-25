/** Dos fuentes sintéticas de QA para comprobar el pipeline 1.3; nunca trabajo real. */
import { readFileSync } from "node:fs";
import { randomUUID, createHash } from "node:crypto";
import { Pool } from "pg";
import { createIntake } from "../src/server/intake.js";
import { readState } from "../src/server/db.js";
const connection = process.env.TEST_DATABASE_URL;
if (!connection || new URL(connection).pathname !== "/hpi_quotes_test")
  throw Error("Sólo hpi_quotes_test");
const pool = new Pool({ connectionString: connection, max: 2 });
const actor = "fixture-pipeline-13";
try {
  const state = (await readState(pool, "work")).state;
  const ot = state.ots.find((o) => o.code === "OT-ING");
  const request = state.requests.find((r) => r.otId === ot?.id);
  if (!ot || !request)
    throw Error("Falta la OT/solicitud ficticia de QA; no inferir identidades");
  const pdf = readFileSync("/evidence/fixtures/quote-multipage.pdf");
  const manifest = JSON.parse(
    readFileSync("/evidence/fixtures/quote-multipage-manifest.json", "utf8"),
  );
  if (createHash("sha256").update(pdf).digest("hex") !== manifest.sha256)
    throw Error("Cambió el PDF respecto del esperado");
  const cases = [
    {
      title: "EVAL 1.3 pipeline · respuesta negativa",
      filename: "respuesta-negativa.txt",
      mime: "text/plain",
      bytes: Buffer.from(
        "Respuesta de proveedor. SEL-1 Sello de pistón. Cantidad solicitada 2 und. No disponible. No cotizamos este ítem y no tenemos precio.",
      ),
    },
    {
      title: "EVAL 1.3 pipeline · PDF dos páginas",
      filename: "quote-multipage.pdf",
      mime: "application/pdf",
      bytes: pdf,
    },
  ];
  for (const entry of cases) {
    const existing = (
      await pool.query(
        "SELECT id,status FROM intake_sources WHERE workspace='work' AND actor=$1 AND title=$2",
        [actor, entry.title],
      )
    ).rows[0];
    const result =
      existing ??
      (await createIntake(pool, {
        ...entry,
        space: "work",
        actor,
        key: randomUUID(),
        context: {
          purpose: "quote",
          otId: ot.id,
          requestId: request.id,
          language: "es",
          originChannel: "email",
        },
      }));
    console.log(
      JSON.stringify({
        title: entry.title,
        sourceId: result.id,
        status: result.status,
        reused: !!existing,
      }),
    );
  }
} finally {
  await pool.end();
}
