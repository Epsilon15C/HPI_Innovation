/** Verificación de sólo lectura antes de la revisión humana de los fixtures 1.3. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Pool } from "pg";
import { blockers } from "../src/shared/intake-contract.js";
const connection = process.env.TEST_DATABASE_URL;
if (!connection || new URL(connection).pathname !== "/hpi_quotes_test")
  throw Error("Sólo hpi_quotes_test");
const pool = new Pool({ connectionString: connection, max: 1 });
const db = await pool.connect();
try {
  await db.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
  const sources = (
    await db.query(
      "SELECT s.*,r.profile FROM intake_sources s LEFT JOIN intake_runs r ON r.id=s.current_run WHERE s.actor='fixture-pipeline-13' AND s.workspace='work' ORDER BY s.created_at",
    )
  ).rows;
  assert.equal(sources.length, 2);
  if (sources.some((s) => s.status !== "succeeded")) {
    console.log(
      JSON.stringify({
        pending: sources.map((s) => ({
          id: s.id,
          title: s.title,
          status: s.status,
          stage: s.stage,
          error: s.error,
        })),
      }),
    );
    process.exitCode = 2;
  } else {
    const manifest = JSON.parse(
      readFileSync("/evidence/fixtures/quote-multipage-manifest.json", "utf8"),
    );
    const result = [];
    for (const source of sources) {
      assert.equal(source.profile.prompt, "hpi-extract/1.5");
      assert.equal(source.profile.contract, "hpi-intake/1.1");
      assert.equal(source.profile.evidenceConstraint, "literal-spans/1.1");
      assert.match(source.profile.schemaSha256, /^[a-f0-9]{64}$/);
      assert.equal(source.profile.batching, "hpi-batch/1.1");
      assert.equal(
        source.profile.modelSha256,
        "3605803b982cb64aead44f6c1b2ae36e3acdb41d8e46c8a94c6533bc4c67e597",
      );
      assert.equal(
        source.profile.runtimePolicy,
        "llama-b11854-auto-fit1536-fa-kv8-v1",
      );
      const rows = (
        await db.query(
          "SELECT * FROM intake_rows WHERE run_id=$1 ORDER BY ordinal",
          [source.current_run],
        )
      ).rows;
      assert.equal(
        (
          await db.query(
            "SELECT count(*)::int n FROM intake_links WHERE source_id=$1",
            [source.id],
          )
        ).rows[0].n,
        0,
        "El procesador no registra respuestas/ofertas por sí solo",
      );
      for (const row of rows) {
        assert.equal(row.kind, "quote");
        assert.equal(row.status, "proposed");
        assert.equal(row.fields.readingReviewed, false);
        assert.equal(row.fields.technicalReviewed, false);
        assert.equal(row.evidence.normalizerVersion, "hpi-normalizer/1.3");
      }
      if (source.mime === "text/plain") {
        assert.equal(rows.length, 1);
        const fields = rows[0].fields;
        assert.equal(fields.reference, "SEL-1");
        assert.equal(fields.quantity, "2");
        assert.equal(fields.unit, "und");
        assert.equal(fields.tax, "no_indicado");
        for (const key of ["unitPrice", "currency", "leadDays", "validUntil"])
          assert.equal(fields[key], null, key);
        assert.ok(fields.matchedItemId);
        assert.ok(
          blockers({ ...fields, readingReviewed: true }, "quote", [
            fields.matchedItemId,
          ]).includes("Precio unitario pendiente"),
        );
      } else {
        assert.equal(rows.length, 2);
        for (const expected of manifest.expected) {
          const row = rows.find(
            (r) => r.fields.reference === expected.reference,
          );
          assert.ok(row, expected.reference);
          for (const key of [
            "quantity",
            "unitPrice",
            "currency",
            "tax",
            "leadDays",
            "validUntil",
          ])
            assert.equal(
              row.fields[key],
              expected[key],
              expected.reference + "." + key,
            );
          assert.equal(row.evidence.page, expected.page);
          assert.equal(
            row.evidence.method,
            expected.page === 1 ? "native" : "ocr",
          );
        }
        assert.equal(
          rows.find((r) => r.fields.reference === "BUJ-2").fields.matchedItemId,
          null,
          "Código no solicitado queda pendiente de vínculo",
        );
      }
      const calls = (
        await db.query(
          "SELECT count(*)::int n FROM intake_model_calls WHERE run_id=$1",
          [source.current_run],
        )
      ).rows[0].n;
      assert.ok(calls > 0, "Llamadas reales guardadas en PostgreSQL");
      result.push({
        sourceId: source.id,
        title: source.title,
        profile: source.profile,
        calls,
        rows: rows.map((r) => ({ fields: r.fields, evidence: r.evidence })),
      });
    }
    console.log(
      JSON.stringify(
        { passed: true, phase: "before-human-review", sources: result },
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
