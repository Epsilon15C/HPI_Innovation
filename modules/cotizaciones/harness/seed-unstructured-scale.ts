import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { Pool } from "pg";
import { createIntake } from "../src/server/intake.js";
import { readState } from "../src/server/db.js";
const url = process.env.TEST_DATABASE_URL;
if (!url || new URL(url).pathname != "/hpi_quotes_test")
  throw Error("Sólo hpi_quotes_test");
const pool = new Pool({ connectionString: url, max: 2 }),
  count = Number(process.argv[2] ?? 12);
if (![12, 500].includes(count)) throw Error("Lote de 12 o 500");
try {
  const { state } = await readState(pool, "work"),
    ot = state.ots.find((o) => o.code === "OT-ESCALA-500")!,
    request = state.requests.find((r) => r.otId === ot.id)!;
  const title = `ESCALA TXT ${count} · modelo local`;
  if (
    (await pool.query("select 1 from intake_sources where title=$1", [title]))
      .rowCount
  )
    throw Error(
      "Lote ya existe; usa su control de reintento para conservar historial",
    );
  const context = {
    purpose: "quote",
    otId: ot.id,
    requestId: request.id,
    language: "es",
    originChannel: "whatsapp",
  };
  const text = Array.from(
    { length: count },
    (_, n) =>
      `ITEM-${String(n + 1).padStart(4, "0")} Sello industrial ${n + 1}. Cantidad 2 und. Precio unitario ${n === 0 ? "0" : "12.50"} PEN. Impuestos incluidos. Entrega 0 días. Vigente hasta 2026-12-01.`,
  ).join("\n");
  const source = await createIntake(pool, {
    space: "work",
    actor: "fixture-unstructured-scale",
    title,
    filename: `cotizacion-${count}.txt`,
    mime: "text/plain",
    bytes: Buffer.from(text),
    context,
    key: randomUUID(),
  });
  let voice;
  if (count === 12)
    voice = await createIntake(pool, {
      space: "work",
      actor: "fixture-asr-turbo",
      title: "EVAL turbo · voice.wav",
      filename: "voice.wav",
      mime: "audio/wav",
      bytes: readFileSync("/evidence/fixtures/voice.wav"),
      context,
      key: randomUUID(),
    });
  console.log(
    JSON.stringify({
      synthetic: true,
      count,
      id: source.id,
      voiceId: voice?.id,
      expectedChunks: Math.ceil(count / 6),
      requestId: request.id,
      otId: ot.id,
    }),
  );
} finally {
  await pool.end();
}
