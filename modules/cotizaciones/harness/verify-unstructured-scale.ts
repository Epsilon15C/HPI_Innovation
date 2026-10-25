/** Sólo lectura. Verifica el fixture TXT completo; un bloque de seis no es éxito de 500. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { Pool } from "pg";
import { modelOutputSchema } from "../src/shared/intake-contract.js";
import { StateSchema } from "../src/shared/domain.js";

const connection = process.env.TEST_DATABASE_URL;
if (!connection || new URL(connection).pathname !== "/hpi_quotes_test")
  throw Error("Sólo hpi_quotes_test");
const pool = new Pool({ connectionString: connection, max: 1 });
const db = await pool.connect();
const requiredProfile = {
  contract: "hpi-intake/1.1",
  prompt: "hpi-extract/1.5",
  batching: "hpi-batch/1.1",
  repair: "hpi-repair/1.1",
  evidenceConstraint: "literal-spans/1.1",
  runtimePolicy: "llama-b11854-auto-fit1536-fa-kv8-v1",
  model: "hpi-qwen3-4b-intake-v1",
  modelSha256:
    "3605803b982cb64aead44f6c1b2ae36e3acdb41d8e46c8a94c6533bc4c67e597",
};
function verifyProfile(profile: Record<string, unknown>) {
  for (const [key, value] of Object.entries(requiredProfile))
    assert.equal(profile[key], value, key);
  assert.match(String(profile.schemaSha256), /^[a-f0-9]{64}$/);
}
try {
  await db.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
  await db.query("SET LOCAL statement_timeout='15s'");
  const source = (
    await db.query(
      "SELECT * FROM intake_sources WHERE id='ccdd2156-1d6d-4f96-811b-d2b902c39f3b' AND workspace='work' AND actor='fixture-unstructured-scale'",
    )
  ).rows[0];
  assert.ok(source, "Fixture de 500 ausente");
  assert.equal(source.mime, "text/plain");
  assert.equal(source.filename, "cotizacion-500.txt");
  assert.equal(
    createHash("sha256").update(source.bytes).digest("hex"),
    source.sha256,
  );
  const original = source.bytes.toString("utf8");
  const expectedLines = Array.from(
    { length: 500 },
    (_, n) =>
      `ITEM-${String(n + 1).padStart(4, "0")} Sello industrial ${n + 1}. Cantidad 2 und. Precio unitario ${n === 0 ? "0" : "12.50"} PEN. Impuestos incluidos. Entrega 0 días. Vigente hasta 2026-12-01.`,
  );
  assert.equal(
    original,
    expectedLines.join("\n"),
    "No cambiar el fixture para aprobar",
  );
  const calls = (
    await db.query(
      "SELECT ordinal,attempt,payload FROM intake_model_calls WHERE run_id=$1 ORDER BY ordinal,attempt",
      [source.current_run],
    )
  ).rows;
  const accepted = calls.filter(
    (call) =>
      !("validationError" in call.payload) &&
      call.payload.response?.choices?.[0]?.finish_reason === "stop",
  );
  for (const call of accepted) verifyProfile(call.payload.profile);
  const completeBlocks = new Set(accepted.map((call) => call.ordinal)).size;
  const progress = {
    sourceId: source.id,
    runId: source.current_run,
    observedAt: new Date().toISOString(),
    status: source.status,
    stage: source.stage,
    heartbeatAt: source.updated_at,
    progress: source.progress,
    completeBlocks,
    expectedBlocks: 84,
    storedCalls: calls.length,
    error: source.error,
  };
  if (source.status !== "succeeded") {
    console.log(JSON.stringify({ pending: true, ...progress }, null, 2));
    process.exitCode = 2;
  } else {
    const run = (
      await db.query("SELECT * FROM intake_runs WHERE id=$1", [
        source.current_run,
      ])
    ).rows[0];
    verifyProfile(run.profile);
    assert.equal(run.status, "succeeded");
    assert.equal(run.metrics.engine, "local-llm");
    assert.equal(run.metrics.chunks, 84);
    const chunks = (
      await db.query(
        "SELECT * FROM intake_chunks WHERE run_id=$1 ORDER BY ordinal",
        [source.current_run],
      )
    ).rows;
    assert.equal(chunks.length, 84);
    for (const [index, chunk] of chunks.entries()) {
      assert.equal(chunk.ordinal, index);
      verifyProfile(chunk.profile);
      const output = modelOutputSchema.parse(chunk.output);
      assert.equal(output.document_kind, "quote");
      assert.equal(
        output.rows.length,
        index === 83 ? 2 : 6,
        `Bloque ${index + 1}`,
      );
    }
    const segments = (
      await db.query("SELECT * FROM intake_segments WHERE run_id=$1", [
        source.current_run,
      ])
    ).rows;
    assert.equal(segments.length, 1);
    assert.equal(segments[0].text, original);
    assert.equal(segments[0].method, "text");
    const state = StateSchema.parse(
      (await db.query("SELECT payload FROM workspaces WHERE name='work'"))
        .rows[0].payload,
    );
    const request = state.requests.find(
      (r) => r.id === source.context.requestId,
    );
    assert.ok(request);
    const rows = (
      await db.query(
        "SELECT * FROM intake_rows WHERE run_id=$1 ORDER BY ordinal",
        [source.current_run],
      )
    ).rows;
    assert.equal(rows.length, 500);
    const seen = new Set<string>();
    for (const [index, row] of rows.entries()) {
      const reference = row.fields.reference;
      assert.match(reference, /^ITEM-\d{4}$/);
      const itemNumber = Number(reference.slice(5));
      assert.ok(itemNumber >= 1 && itemNumber <= 500, reference);
      assert.equal(row.ordinal, index);
      assert.equal(row.kind, "quote");
      assert.equal(
        row.status,
        "proposed",
        "Ejecutar antes de revisar/aplicar este lote",
      );
      const expected = {
        reference,
        quantity: "2",
        unit: "und",
        unitPrice: itemNumber === 1 ? "0" : "12.50",
        currency: "PEN",
        tax: "incluido",
        leadDays: 0,
        validUntil: "2026-12-01",
        category: "repuesto",
        readingReviewed: false,
        technicalReviewed: false,
      };
      for (const [key, value] of Object.entries(expected))
        assert.equal(row.fields[key], value, `${reference}.${key}`);
      const item = state.items.find(
        (i) => i.otId === source.context.otId && i.code === reference,
      );
      assert.ok(item, reference);
      assert.ok(request.itemIds.includes(item.id), reference);
      assert.equal(row.fields.matchedItemId, item.id, reference);
      assert.equal(row.evidence.normalizerVersion, "hpi-normalizer/1.3");
      assert.equal(row.evidence.method, "text");
      assert.equal(row.evidence.segment, 0);
      assert.ok(original.includes(row.evidence.quote));
      assert.ok(row.evidence.quote.includes(reference));
      seen.add(reference);
    }
    assert.equal(seen.size, 500);
    assert.equal(
      (
        await db.query(
          "SELECT count(*)::int n FROM intake_links WHERE source_id=$1",
          [source.id],
        )
      ).rows[0].n,
      0,
    );
    console.log(
      JSON.stringify(
        {
          passed: true,
          phase: "before-human-review",
          ...progress,
          rows: rows.length,
          uniqueReferences: seen.size,
          profile: run.profile,
          metrics: run.metrics,
        },
        null,
        2,
      ),
    );
  }
} finally {
  await db.query("ROLLBACK");
  db.release();
  await pool.end();
}
