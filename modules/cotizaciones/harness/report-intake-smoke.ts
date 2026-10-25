import { Pool } from "pg";
const url = process.env.DATABASE_URL;
if (!url || new URL(url).pathname !== "/hpi_quotes_test")
  throw Error("Sólo base desechable hpi_quotes_test");
const pool = new Pool({ connectionString: url, max: 2 });
const sources = (
  await pool.query(
    "SELECT id,filename,status,sha256,current_run,error FROM intake_sources WHERE actor='fixture-engine-smoke' ORDER BY created_at",
  )
).rows;
const results = [];
for (const source of sources) {
  const rows = (
    await pool.query(
      "SELECT ordinal,kind,fields,flags,evidence FROM intake_rows WHERE source_id=$1 AND run_id=$2 ORDER BY ordinal",
      [source.id, source.current_run],
    )
  ).rows;
  const run = (
    await pool.query("SELECT profile,metrics FROM intake_runs WHERE id=$1", [
      source.current_run,
    ])
  ).rows[0];
  const segments = (
    await pool.query(
      "SELECT ordinal,text,method,confidence,page,start_ms,end_ms,metadata FROM intake_segments WHERE run_id=$1 ORDER BY ordinal",
      [source.current_run],
    )
  ).rows;
  const calls = (
    await pool.query(
      "SELECT ordinal,attempt,payload->>'elapsedMs' AS elapsed_ms FROM intake_model_calls WHERE run_id=$1 ORDER BY ordinal,attempt",
      [source.current_run],
    )
  ).rows;
  const first = rows[0],
    expected = source.filename === "quote-500.csv" ? 500 : 1;
  const differences = first
    ? Object.entries({
        quantity: "2",
        unitPrice: "0",
        currency: "PEN",
        tax: "incluido",
        leadDays: 0,
        validUntil: "2026-12-01",
        category: "repuesto",
      })
        .filter(([key, value]) => first.fields[key] !== value)
        .map(([key, value]) => ({
          field: key,
          expected: value,
          actual: first.fields[key],
        }))
    : [];
  results.push({
    ...source,
    rows: rows.length,
    expectedRows: expected,
    differences,
    firstRow: first,
    segments,
    run,
    calls,
  });
}
console.log(
  JSON.stringify(
    { synthetic: true, generatedAt: new Date().toISOString(), results },
    null,
    2,
  ),
);
if (
  results.some(
    (result) =>
      result.status !== "succeeded" || result.rows !== result.expectedRows,
  )
)
  process.exitCode = 1;
await pool.end();
