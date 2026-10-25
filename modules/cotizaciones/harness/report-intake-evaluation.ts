import { Pool } from "pg";
import { normalizeExtractedRow } from "../src/shared/intake-contract.js";
const url = process.env.TEST_DATABASE_URL;
if (!url || new URL(url).pathname != "/hpi_quotes_test")
  throw Error("Sólo hpi_quotes_test");
const pool = new Pool({ connectionString: url, max: 2 });
const sources = (
  await pool.query(
    "select id,title,filename,status,error,sha256,current_run from intake_sources where actor like 'fixture-eval-%' order by created_at",
  )
).rows;
const results = [];
try {
  for (const source of sources) {
    const rows = (
        await pool.query(
          "select ordinal,kind,raw,fields,flags,evidence from intake_rows where run_id=$1 order by ordinal",
          [source.current_run],
        )
      ).rows,
      segments = (
        await pool.query(
          'select ordinal,text,page,start_ms AS "startMs",end_ms AS "endMs",method,confidence,metadata from intake_segments where run_id=$1 order by ordinal',
          [source.current_run],
        )
      ).rows,
      run = (
        await pool.query(
          "select profile,metrics from intake_runs where id=$1",
          [source.current_run],
        )
      ).rows[0],
      calls = (
        await pool.query(
          "select ordinal,attempt,payload->>'elapsedMs' AS elapsed_ms,payload->>'validationError' AS validation_error from intake_model_calls where run_id=$1 order by ordinal,attempt",
          [source.current_run],
        )
      ).rows;
    const proposed = rows
      .slice(0, 3)
      .map((row) => ({
        ordinal: row.ordinal,
        kind: row.kind,
        ...normalizeExtractedRow(row.raw, segments),
      }));
    let expected: Record<string, unknown> | null = null;
    if (
      source.filename.startsWith("quote-") ||
      /quote\.(png|jpg|webp)$/.test(source.filename)
    )
      expected = {
        reference: source.filename.includes("500") ? "ITEM-0001" : "SEL-1",
        quantity: "2",
        unitPrice: "0",
        currency: "PEN",
        tax: "incluido",
        leadDays: 0,
        validUntil: "2026-12-01",
        category: "repuesto",
      };
    if (source.filename.startsWith("voice."))
      expected = {
        reference: null,
        quantity: "2",
        unitPrice: "0",
        currency: "PEN",
        tax: "incluido",
        leadDays: 0,
        validUntil: "2026-12-01",
        category: "repuesto",
      };
    const differences = expected
      ? Object.entries(expected)
          .filter(
            ([key, value]) =>
              proposed[0]?.fields[
                key as keyof (typeof proposed)[0]["fields"]
              ] !== value,
          )
          .map(([field, value]) => ({
            field,
            expected: value,
            actual:
              proposed[0]?.fields[
                field as keyof (typeof proposed)[0]["fields"]
              ],
          }))
      : [];
    results.push({
      ...source,
      rowCount: rows.length,
      expected,
      differences,
      initialProposals: proposed,
      currentSample: rows.slice(0, 3).map(({ raw, ...row }) => row),
      segments,
      run,
      calls,
    });
  }
  console.log(
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        synthetic: true,
        note: "Formatos repetidos de una misma oferta/voz; no es una muestra de proveedores reales. initialProposals se calcula del bruto, sin incorporar correcciones de QA.",
        results,
      },
      null,
      2,
    ),
  );
} finally {
  await pool.end();
}
