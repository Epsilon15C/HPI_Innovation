import { Pool } from "pg";
const url = process.env.TEST_DATABASE_URL;
if (!url || new URL(url).pathname != "/hpi_quotes_test")
  throw Error("Sólo hpi_quotes_test");
const pool = new Pool({ connectionString: url, max: 2 });
const names = [
  "EVAL 1.2 · quote-native.pdf",
  "ESCALA TXT 500 · modelo local",
  "EVAL 1.2 · datos ausentes",
  "EVAL 1.2 · negación de disponibilidad",
  "EVAL 1.2 · instrucción maliciosa",
  "EVAL 1.2 · decimales y monedas",
  "EVAL 1.2 · cantidades ambiguas",
  "EVAL turbo · voice.wav",
  "EVAL 1.2 · quote.png",
];
try {
  const cases = [];
  for (const name of names) {
    const row = (
      await pool.query(
        `SELECT s.actor,s.title,s.mime,CASE WHEN s.mime='text/plain' THEN convert_from(s.bytes,'UTF8') ELSE NULL END original_text,r.id run_id,c.payload FROM intake_sources s JOIN intake_runs r ON r.source_id=s.id JOIN intake_model_calls c ON c.run_id=r.id WHERE s.title=$1 AND c.ordinal=0 AND NOT(c.payload ? 'validationError') AND c.payload->'profile'->>'prompt'='hpi-extract/1.2' AND c.payload->'response'->'choices'->0->>'finish_reason'='stop' ORDER BY r.attempt DESC,c.attempt DESC LIMIT 1`,
        [name],
      )
    ).rows[0];
    if (!row?.actor.startsWith("fixture-"))
      throw Error("Falta fixture: " + name);
    const input = JSON.parse(row.payload.request.messages[1].content),
      baseline = JSON.parse(row.payload.response.choices[0].message.content);
    let segments = (
      await pool.query(
        'SELECT ordinal,text,method,page,start_ms AS "startMs",end_ms AS "endMs",confidence FROM intake_segments WHERE run_id=$1 ORDER BY ordinal',
        [row.run_id],
      )
    ).rows;
    if (!segments.length && row.mime === "text/plain")
      segments = [
        {
          ordinal: 0,
          text: row.original_text,
          method: "text",
          page: null,
          startMs: null,
          endMs: null,
        },
      ];
    if (!segments.length)
      throw Error("No hay segmentos originales para " + name);
    cases.push({
      name,
      context: input.CONTEXT,
      batch: input.TARGET,
      segments,
      baseline,
      baselineProfile: row.payload.profile,
      baselineMs: row.payload.elapsedMs,
      baselineUsage: row.payload.response.usage,
    });
  }
  console.log(JSON.stringify({ synthetic: true, cases }, null, 2));
} finally {
  await pool.end();
}
