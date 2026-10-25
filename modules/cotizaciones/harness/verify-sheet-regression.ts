/** Ejecutar antes de modificar las propuestas; sólo lectura en la base desechable. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Pool } from "pg";
const connection = process.env.TEST_DATABASE_URL;
if (!connection || new URL(connection).pathname !== "/hpi_quotes_test")
  throw Error("Sólo hpi_quotes_test");
const pool = new Pool({ connectionString: connection, max: 1 });
const db = await pool.connect();
try {
  await db.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
  const sources = (
    await db.query(
      "SELECT s.*,r.profile FROM intake_sources s LEFT JOIN intake_runs r ON r.id=s.current_run WHERE s.actor='fixture-sheet-11' AND s.workspace='work'",
    )
  ).rows;
  assert.equal(sources.length, 1);
  const source = sources[0];
  if (source.status !== "succeeded") {
    console.log(
      JSON.stringify({
        pending: true,
        id: source.id,
        status: source.status,
        stage: source.stage,
        error: source.error,
      }),
    );
    process.exitCode = 2;
  } else {
    const manifest = JSON.parse(
      readFileSync("/evidence/fixtures/quote-sheets-manifest.json", "utf8"),
    );
    assert.equal(source.sha256, manifest.sha256);
    assert.equal(source.profile.engine, "standard-table/1.1");
    assert.equal(source.profile.contract, "hpi-intake/1.1");
    assert.equal(source.profile.model, null);
    const segments = (
      await db.query(
        "SELECT ordinal,metadata FROM intake_segments WHERE run_id=$1 ORDER BY ordinal",
        [source.current_run],
      )
    ).rows;
    const rows = (
      await db.query(
        "SELECT * FROM intake_rows WHERE run_id=$1 ORDER BY ordinal",
        [source.current_run],
      )
    ).rows;
    assert.equal(rows.length, 3);
    assert.equal(segments.length, 3);
    for (const [index, expected] of manifest.expected.entries()) {
      const segment = segments[index],
        row = rows[index];
      assert.equal(segment.ordinal, index);
      assert.equal(segment.metadata.sheet, expected.sheet);
      assert.equal(segment.metadata.sourceRow, expected.sourceRow);
      assert.equal(segment.metadata.positionVersion, "sheet-row/1.0");
      assert.equal(row.kind, "quote");
      assert.equal(row.status, "proposed");
      assert.equal(row.fields.reference, expected.referencia);
      assert.equal(row.fields.quantity, String(expected.cantidad));
      assert.equal(row.fields.unit, expected.unidad);
      assert.equal(Number(row.fields.unitPrice), expected.precio_unitario);
      assert.equal(row.fields.currency, expected.moneda);
      assert.equal(row.fields.tax, expected.impuestos);
      assert.equal(row.fields.leadDays, expected.plazo_dias);
      assert.equal(row.fields.validUntil, expected.vigencia);
      assert.equal(row.fields.category, expected.categoria);
      assert.equal(row.fields.readingReviewed, false);
      assert.equal(row.fields.technicalReviewed, false);
      assert.equal(row.evidence.segment, index);
      assert.equal(row.evidence.method, "table");
      if (index === 0) assert.ok(row.fields.matchedItemId);
      else assert.equal(row.fields.matchedItemId, null);
    }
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
          sourceId: source.id,
          profile: source.profile,
          positions: segments.map((s) => s.metadata),
          rows: rows.map((r) => r.fields),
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
