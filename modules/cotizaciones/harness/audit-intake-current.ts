/** Auditoría de sólo lectura sobre fixtures de la base desechable. No certifica calidad del modelo. */
import { Pool } from "pg";
import { createHash } from "node:crypto";
const connection = process.env.TEST_DATABASE_URL;
if (!connection || new URL(connection).pathname !== "/hpi_quotes_test")
  throw Error("Auditoría permitida sólo en hpi_quotes_test");
const pool = new Pool({ connectionString: connection, max: 1 });
const db = await pool.connect();
try {
  await db.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
  await db.query("SET LOCAL statement_timeout='15s'");
  const observedAt = (await db.query("SELECT now() AS at")).rows[0].at;
  const sources = (
    await db.query(
      `SELECT id,title,filename,mime,size,sha256,status,current_run,context,progress,stage,updated_at FROM intake_sources WHERE actor LIKE 'fixture-%' OR actor IN ('prueba-intake','intake-sales') ORDER BY created_at,id`,
    )
  ).rows;
  const evidence = [];
  for (const source of sources) {
    const original = (
      await db.query("SELECT bytes FROM intake_sources WHERE id=$1", [
        source.id,
      ])
    ).rows[0].bytes;
    const originalValid =
      createHash("sha256").update(original).digest("hex") === source.sha256 &&
      original.length === source.size;
    const runs = (
      await db.query(
        "SELECT attempt,status,profile,metrics,error FROM intake_runs WHERE source_id=$1 ORDER BY attempt",
        [source.id],
      )
    ).rows;
    const rows = source.current_run
      ? (
          await db.query(
            "SELECT count(*)::int total,count(*) FILTER(WHERE status='applied')::int applied,count(*) FILTER(WHERE fields->>'unitPrice'='0')::int zero_price,count(*) FILTER(WHERE fields->>'technicalReviewed'='true')::int technical_reviewed FROM intake_rows WHERE run_id=$1",
            [source.current_run],
          )
        ).rows[0]
      : null;
    const segments = source.current_run
      ? (
          await db.query(
            `SELECT ordinal,method,page,start_ms,end_ms,length(text) text_length,confidence,metadata->>'model' model,metadata->>'modelRevision' model_revision,metadata->>'modelSha256' model_sha256,metadata->>'groupingVersion' grouping_version,CASE WHEN jsonb_typeof(metadata->'utterances')='array' THEN jsonb_array_length(metadata->'utterances') ELSE 0 END utterances,CASE WHEN jsonb_typeof(metadata->'words')='array' THEN jsonb_array_length(metadata->'words') ELSE 0 END ocr_words,preview IS NOT NULL has_preview FROM intake_segments WHERE run_id=$1 ORDER BY ordinal`,
            [source.current_run],
          )
        ).rows
      : [];
    const links = (
      await db.query(
        "SELECT request_id,message_id FROM intake_links WHERE source_id=$1",
        [source.id],
      )
    ).rows;
    evidence.push({ ...source, originalValid, runs, rows, segments, links });
  }
  const scale = evidence.find(
    (source) => source.title === "ESCALA TXT 500 · modelo local",
  );
  const scaleCalls = scale
    ? (
        await db.query(
          `SELECT count(DISTINCT c.ordinal)::int complete_ordinals FROM intake_model_calls c JOIN intake_runs r ON r.id=c.run_id WHERE r.source_id=$1 AND c.payload->'response'->'choices'->0->>'finish_reason'='stop' AND NOT(c.payload ? 'validationError')`,
          [scale.id],
        )
      ).rows[0]
    : null;
  const workspaces = (
    await db.query(
      "SELECT name,revision,jsonb_array_length(payload->'items') items,jsonb_array_length(payload->'offers') offers,jsonb_array_length(payload->'messages') messages FROM workspaces ORDER BY name",
    )
  ).rows;
  const methods = [
    ...new Set(
      evidence.flatMap((source) =>
        source.segments.map((segment: any) => segment.method),
      ),
    ),
  ];
  const mimes = [
    ...new Set(
      evidence
        .filter((source) => source.status === "succeeded")
        .map((source) => source.mime),
    ),
  ];
  console.log(
    JSON.stringify(
      {
        observedAt,
        database: "hpi_quotes_test",
        readOnly: true,
        originalHashesValid: evidence.every((source) => source.originalValid),
        sourceCount: evidence.length,
        succeededMimes: mimes,
        methods,
        workspaces,
        scale: scale
          ? {
              id: scale.id,
              status: scale.status,
              progress: scale.progress,
              stage: scale.stage,
              heartbeatAt: scale.updated_at,
              rows: scale.rows,
              completeOrdinalsAcrossAttempts: scaleCalls?.complete_ordinals,
            }
          : null,
        sources: evidence,
      },
      null,
      2,
    ),
  );
} finally {
  await db.query("ROLLBACK");
  db.release();
  await pool.end();
}
