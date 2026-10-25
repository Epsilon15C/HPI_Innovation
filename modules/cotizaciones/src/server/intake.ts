import { type Pool, type PoolClient } from "pg";
import { randomUUID, createHash } from "node:crypto";
import { z } from "zod";
import { digest } from "./db.js";
import { StateSchema } from "../shared/domain.js";
import {
  intakeContextSchema,
  modelOutputSchema,
  normalizeExtractedRow,
  reviewedFieldsSchema,
} from "../shared/intake-contract.js";
export { applyIntakeRows, registerIntakeResponse } from "./intake-apply.js";
export async function reviewIntakeRows(
  pool: Pool,
  space: string,
  id: string,
  input: unknown,
  actor: string,
) {
  const value = z
    .object({
      sourceRevision: z.number().int().positive(),
      readingReviewed: z.boolean(),
      rows: z
        .array(
          z
            .object({
              id: z.string().uuid(),
              revision: z.number().int().positive(),
            })
            .strict(),
        )
        .min(1)
        .max(100),
    })
    .strict()
    .parse(input);
  if (new Set(value.rows.map((r) => r.id)).size !== value.rows.length)
    throw intakeFail("Filas repetidas");
  return intakeTransaction(pool, async (db) => {
    const source = (
      await db.query(
        "SELECT * FROM intake_sources WHERE id=$1 AND workspace=$2 FOR UPDATE",
        [id, space],
      )
    ).rows[0];
    if (!source) throw intakeFail("Fuente inexistente", 404);
    if (
      source.status !== "succeeded" ||
      source.revision !== value.sourceRevision
    )
      throw intakeFail("Cambió la revisión de la fuente. Actualiza.", 409);
    const rows = (
      await db.query(
        "SELECT * FROM intake_rows WHERE source_id=$1 AND run_id=$2 AND id=ANY($3::uuid[]) ORDER BY ordinal FOR UPDATE",
        [id, source.current_run, value.rows.map((r) => r.id)],
      )
    ).rows;
    if (rows.length !== value.rows.length)
      throw intakeFail("Filas ajenas a esta ejecución");
    if (
      rows.some(
        (row) =>
          row.status !== "proposed" ||
          row.revision !== value.rows.find((r) => r.id === row.id)!.revision,
      )
    )
      throw intakeFail("Cambió la revisión de una fila. Actualiza.", 409);
    const updated = [];
    for (const row of rows) {
      const fields = reviewedFieldsSchema.parse({
        ...row.fields,
        readingReviewed: value.readingReviewed,
      });
      const next = (
        await db.query(
          "UPDATE intake_rows SET fields=$2,revision=revision+1,updated_at=now() WHERE id=$1 RETURNING *",
          [row.id, fields],
        )
      ).rows[0];
      await intakeEvent(
        db,
        space,
        actor,
        "intakeRowReviewed",
        {
          rowId: row.id,
          revision: row.revision,
          before: row.fields,
          batch: true,
        },
        { revision: next.revision, after: fields },
      );
      updated.push(next);
    }
    return { rows: updated };
  });
}
export const intakeSummaryColumns = `id,workspace,actor,title,filename,mime,size,sha256,context,status,progress,stage,error,attempts,current_run,revision,created_at,updated_at`;
export const intakeFail = (message: string, statusCode = 422) =>
  Object.assign(new Error(message), { statusCode });
export async function intakeTransaction<T>(
  pool: Pool,
  fn: (db: PoolClient) => Promise<T>,
) {
  const db = await pool.connect();
  try {
    await db.query("BEGIN");
    const result = await fn(db);
    await db.query("COMMIT");
    return result;
  } catch (error) {
    await db.query("ROLLBACK");
    throw error;
  } finally {
    db.release();
  }
}
export async function intakeEvent(
  db: PoolClient,
  space: string,
  actor: string,
  action: string,
  input: unknown,
  result: unknown,
) {
  await db.query(
    "INSERT INTO events(workspace,actor,action,input,result) VALUES($1,$2,$3,$4,$5)",
    [space, actor, action, input, result],
  );
}
export async function migrateIntake(pool: Pool) {
  await pool.query(`
 CREATE TABLE IF NOT EXISTS intake_schema_versions(version integer PRIMARY KEY,installed_at timestamptz NOT NULL DEFAULT now());
 CREATE TABLE IF NOT EXISTS intake_sources(id uuid PRIMARY KEY,workspace text NOT NULL REFERENCES workspaces(name),actor text NOT NULL,title text NOT NULL,filename text NOT NULL,mime text NOT NULL,size integer NOT NULL,sha256 text NOT NULL,bytes bytea NOT NULL,context jsonb NOT NULL,create_key uuid NOT NULL,input_hash text NOT NULL,status text NOT NULL CHECK(status IN ('queued','running','succeeded','failed','cancelled')),progress integer NOT NULL DEFAULT 0 CHECK(progress BETWEEN 0 AND 100),stage text NOT NULL DEFAULT 'queued',error text,attempts integer NOT NULL DEFAULT 0,recoveries integer NOT NULL DEFAULT 0,current_run uuid,lease_token uuid,lease_until timestamptz,revision integer NOT NULL DEFAULT 1,created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now(),UNIQUE(workspace,create_key));
 CREATE TABLE IF NOT EXISTS intake_runs(id uuid PRIMARY KEY,source_id uuid NOT NULL REFERENCES intake_sources(id),attempt integer NOT NULL,status text NOT NULL,profile jsonb NOT NULL DEFAULT '{}',metrics jsonb NOT NULL DEFAULT '{}',error text,created_at timestamptz NOT NULL DEFAULT now(),finished_at timestamptz,UNIQUE(source_id,attempt));
 CREATE TABLE IF NOT EXISTS intake_segments(run_id uuid NOT NULL REFERENCES intake_runs(id),ordinal integer NOT NULL,text text NOT NULL,page integer,start_ms integer,end_ms integer,method text NOT NULL,confidence real,metadata jsonb NOT NULL,preview bytea,PRIMARY KEY(run_id,ordinal));
 CREATE TABLE IF NOT EXISTS intake_chunks(run_id uuid NOT NULL REFERENCES intake_runs(id),ordinal integer NOT NULL,input_hash text NOT NULL,profile jsonb NOT NULL,output jsonb NOT NULL,PRIMARY KEY(run_id,ordinal));
 CREATE TABLE IF NOT EXISTS intake_rows(id uuid PRIMARY KEY,source_id uuid NOT NULL REFERENCES intake_sources(id),run_id uuid NOT NULL REFERENCES intake_runs(id),ordinal integer NOT NULL,kind text NOT NULL,fields jsonb NOT NULL,raw jsonb NOT NULL,flags jsonb NOT NULL,evidence jsonb NOT NULL,revision integer NOT NULL DEFAULT 1,status text NOT NULL DEFAULT 'proposed' CHECK(status IN ('proposed','applied','rejected')),applied_result jsonb,updated_at timestamptz NOT NULL DEFAULT now(),UNIQUE(run_id,ordinal));
 CREATE TABLE IF NOT EXISTS intake_links(source_id uuid NOT NULL REFERENCES intake_sources(id),request_id text NOT NULL,message_id text NOT NULL,PRIMARY KEY(source_id,request_id));
 CREATE TABLE IF NOT EXISTS intake_applies(workspace text NOT NULL,key uuid NOT NULL,input_hash text NOT NULL,result jsonb NOT NULL,PRIMARY KEY(workspace,key));
 CREATE INDEX IF NOT EXISTS intake_queue ON intake_sources(status,created_at);
 CREATE INDEX IF NOT EXISTS intake_row_page ON intake_rows(source_id,run_id,ordinal);
 CREATE INDEX IF NOT EXISTS intake_row_status ON intake_rows(run_id,status);
 CREATE TABLE IF NOT EXISTS intake_model_calls(run_id uuid NOT NULL REFERENCES intake_runs(id),ordinal integer NOT NULL,attempt integer NOT NULL,payload jsonb NOT NULL,created_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(run_id,ordinal,attempt));
 INSERT INTO intake_schema_versions(version) VALUES(1) ON CONFLICT DO NOTHING;
 `);
}
export async function recordIntakeModelError(
  pool: Pool,
  claim: Claim,
  payload: unknown,
) {
  const value = z
    .object({
      event: z.literal("model_error"),
      ordinal: z.number().int().nonnegative(),
      attempt: z.number().int().positive(),
      error: z.string().max(1500),
    })
    .strict()
    .parse(payload);
  return intakeTransaction(pool, async (db) => {
    await owned(db, claim);
    await db.query(
      "UPDATE intake_model_calls SET payload=payload||jsonb_build_object('validationError',$4::text) WHERE run_id=$1 AND ordinal=$2 AND attempt=$3",
      [claim.runId, value.ordinal, value.attempt, value.error],
    );
  });
}
export async function recordIntakeCall(
  pool: Pool,
  claim: Claim,
  payload: unknown,
) {
  const value = z
    .object({
      event: z.literal("model_call"),
      ordinal: z.number().int().nonnegative(),
      attempt: z.number().int().positive(),
      request: z.record(z.string(), z.unknown()),
      response: z.unknown(),
      elapsedMs: z.number().nonnegative(),
      profile: z.record(z.string(), z.unknown()),
    })
    .strict()
    .parse(payload);
  return intakeTransaction(pool, async (db) => {
    await owned(db, claim);
    await db.query(
      "INSERT INTO intake_model_calls(run_id,ordinal,attempt,payload) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING",
      [claim.runId, value.ordinal, value.attempt, value],
    );
  });
}
export async function readIntakeCheckpoints(
  pool: Pool,
  claim: Claim,
): Promise<any[]> {
  return (
    await pool.query(
      `SELECT c.run_id AS "runId",c.ordinal,c.attempt,c.payload FROM intake_model_calls c JOIN intake_runs r ON r.id=c.run_id WHERE r.source_id=$1 AND r.id<>$2 AND r.status IN ('failed','abandoned') AND NOT(c.payload ? 'validationError') AND c.payload->'response'->'choices'->0->>'finish_reason'='stop' ORDER BY r.attempt DESC,c.ordinal,c.attempt DESC LIMIT 1000`,
      [claim.id, claim.runId],
    )
  ).rows;
}
export async function intakeContext(
  db: PoolClient,
  space: string,
  input: unknown,
) {
  const context = intakeContextSchema.parse(input),
    found = (
      await db.query("SELECT payload FROM workspaces WHERE name=$1", [space])
    ).rows[0];
  if (!found) throw intakeFail("Espacio inexistente");
  const state = StateSchema.parse(found.payload);
  if (context.otId && !state.ots.some((o) => o.id === context.otId))
    throw intakeFail("OT ajena al contexto");
  if (context.requestId) {
    const request = state.requests.find((r) => r.id === context.requestId);
    if (!request || request.otId !== context.otId)
      throw intakeFail("Solicitud ajena a la OT del contexto");
  }
  return { context, state };
}
export async function createIntake(
  pool: Pool,
  input: {
    space: string;
    actor: string;
    title: string;
    filename: string;
    mime: string;
    bytes: Buffer;
    context: unknown;
    key: string;
  },
) {
  const space = z.enum(["work", "demo"]).parse(input.space),
    key = z.string().uuid().parse(input.key),
    title = z.string().trim().min(1).max(180).parse(input.title);
  if (!input.bytes.length || input.bytes.length > 64 * 1024 * 1024)
    throw intakeFail("Fuente vacía o mayor de 64 MiB");
  const sha256 = createHash("sha256").update(input.bytes).digest("hex");
  return intakeTransaction(pool, async (db) => {
    const { context } = await intakeContext(db, space, input.context),
      hash = digest({
        sha256,
        context,
        title,
        filename: input.filename,
        mime: input.mime,
      }),
      id = randomUUID();
    const inserted = await db.query(
      `INSERT INTO intake_sources(id,workspace,actor,title,filename,mime,size,sha256,bytes,context,create_key,input_hash,status) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'queued') ON CONFLICT(workspace,create_key) DO NOTHING RETURNING ${intakeSummaryColumns}`,
      [
        id,
        space,
        input.actor,
        title,
        input.filename,
        input.mime,
        input.bytes.length,
        sha256,
        input.bytes,
        context,
        key,
        hash,
      ],
    );
    if (!inserted.rowCount) {
      const old = (
        await db.query(
          `SELECT ${intakeSummaryColumns},input_hash FROM intake_sources WHERE workspace=$1 AND create_key=$2`,
          [space, key],
        )
      ).rows[0];
      if (old.input_hash !== hash)
        throw intakeFail(
          "Clave de idempotencia reutilizada con otra entrada",
          409,
        );
      delete old.input_hash;
      return old;
    }
    await intakeEvent(
      db,
      space,
      input.actor,
      "intakeCreated",
      {
        id,
        filename: input.filename,
        mime: input.mime,
        size: input.bytes.length,
        sha256,
        context,
      },
      { status: "queued" },
    );
    return inserted.rows[0];
  });
}
export type Claim = {
  id: string;
  runId: string;
  token: string;
  filename: string;
  mime: string;
  bytes: Buffer;
  context: z.infer<typeof intakeContextSchema>;
};
export async function claimIntake(pool: Pool): Promise<Claim | null> {
  return intakeTransaction(pool, async (db) => {
    const source = (
      await db.query(
        "SELECT * FROM intake_sources WHERE status='queued' OR (status='running' AND lease_until<now()) ORDER BY created_at FOR UPDATE SKIP LOCKED LIMIT 1",
      )
    ).rows[0];
    if (!source) return null;
    if (source.status === "running") {
      await db.query(
        "UPDATE intake_runs SET status='abandoned',error='Lease vencido; ejecución interrumpida',finished_at=now() WHERE id=$1",
        [source.current_run],
      );
      if (source.recoveries >= 2) {
        await db.query(
          "UPDATE intake_sources SET status='failed',stage='error',error='Tres ejecuciones interrumpidas; revisa recursos y reintenta',lease_token=null,lease_until=null,updated_at=now() WHERE id=$1",
          [source.id],
        );
        return null;
      }
    }
    const runId = randomUUID(),
      token = randomUUID(),
      attempt = source.attempts + 1;
    await db.query(
      "INSERT INTO intake_runs(id,source_id,attempt,status) VALUES($1,$2,$3,'running')",
      [runId, source.id, attempt],
    );
    await db.query(
      "UPDATE intake_sources SET status='running',progress=1,stage='starting',error=null,attempts=$2,recoveries=recoveries+$3,current_run=$4,lease_token=$5,lease_until=now()+interval '60 seconds',updated_at=now() WHERE id=$1",
      [source.id, attempt, source.status === "running" ? 1 : 0, runId, token],
    );
    return {
      id: source.id,
      runId,
      token,
      filename: source.filename,
      mime: source.mime,
      bytes: source.bytes,
      context: source.context,
    };
  });
}
export async function heartbeatIntake(
  pool: Pool,
  claim: Claim,
  progress = 0,
  stage = "processing",
) {
  const update = await pool.query(
    "UPDATE intake_sources SET lease_until=now()+interval '60 seconds',progress=greatest(progress,$4),stage=$5,updated_at=now() WHERE id=$1 AND current_run=$2 AND lease_token=$3 AND status='running' AND lease_until>now()",
    [
      claim.id,
      claim.runId,
      claim.token,
      Math.max(0, Math.min(99, Math.round(progress))),
      stage.slice(0, 80),
    ],
  );
  return update.rowCount === 1;
}
async function owned(db: PoolClient, claim: Claim) {
  const source = (
    await db.query(
      "SELECT *,lease_until>now() AS live FROM intake_sources WHERE id=$1 FOR UPDATE",
      [claim.id],
    )
  ).rows[0];
  if (
    !source ||
    source.status !== "running" ||
    source.current_run !== claim.runId ||
    source.lease_token !== claim.token ||
    !source.live
  )
    throw intakeFail("La ejecución o su lease ya no están activos", 409);
  return source;
}
const segmentSchema = z
  .object({
    ordinal: z.number().int().nonnegative(),
    text: z.string().max(500000),
    page: z.number().int().positive().nullable(),
    startMs: z.number().int().nonnegative().nullable(),
    endMs: z.number().int().nonnegative().nullable(),
    method: z.enum(["text", "native", "ocr", "asr", "table"]),
    confidence: z.number().min(0).max(1).nullable(),
    metadata: z.record(z.string(), z.unknown()),
    previewBase64: z.string().max(2000000).nullable(),
  })
  .strict();
const bundleSchema = z
  .object({
    segments: z.array(segmentSchema).max(10000),
    chunks: z
      .array(
        z
          .object({
            ordinal: z.number().int().nonnegative(),
            inputHash: z.string().regex(/^[a-f0-9]{64}$/),
            profile: z.record(z.string(), z.unknown()),
            output: modelOutputSchema,
          })
          .strict(),
      )
      .max(1000),
    metrics: z.record(z.string(), z.unknown()),
  })
  .strict();
export async function publishIntake(pool: Pool, claim: Claim, input: unknown) {
  const bundle = bundleSchema.parse(input);
  if (
    new Set(bundle.segments.map((s) => s.ordinal)).size !==
      bundle.segments.length ||
    new Set(bundle.chunks.map((c) => c.ordinal)).size !== bundle.chunks.length
  )
    throw intakeFail("Segmentos o bloques repetidos");
  const normalized = bundle.chunks.flatMap((chunk) =>
    chunk.output.rows.map((raw) => ({
      kind: chunk.output.document_kind,
      ...normalizeExtractedRow(raw, bundle.segments),
    })),
  );
  if (normalized.length > 10000)
    throw intakeFail("Más de 10000 filas; divide la fuente");
  return intakeTransaction(pool, async (db) => {
    const source = await owned(db, claim),
      { state } = await intakeContext(db, source.workspace, source.context);
    for (const segment of bundle.segments)
      await db.query(
        "INSERT INTO intake_segments(run_id,ordinal,text,page,start_ms,end_ms,method,confidence,metadata,preview) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)",
        [
          claim.runId,
          segment.ordinal,
          segment.text,
          segment.page,
          segment.startMs,
          segment.endMs,
          segment.method,
          segment.confidence,
          segment.metadata,
          segment.previewBase64
            ? Buffer.from(segment.previewBase64, "base64")
            : null,
        ],
      );
    for (const chunk of bundle.chunks)
      await db.query("INSERT INTO intake_chunks VALUES($1,$2,$3,$4,$5)", [
        claim.runId,
        chunk.ordinal,
        chunk.inputHash,
        chunk.profile,
        chunk.output,
      ]);
    const seen = new Set<string>();
    for (const [ordinal, row] of normalized.entries()) {
      const request = state.requests.find(
        (r) => r.id === source.context.requestId,
      );
      const matches = row.fields.reference
        ? state.items.filter(
            (i) =>
              i.otId === source.context.otId &&
              (!request || request.itemIds.includes(i.id)) &&
              i.code.trim().toLowerCase() ===
                row.fields.reference!.trim().toLowerCase(),
          )
        : [];
      if (matches.length === 1) {
        row.fields.matchedItemId = matches[0].id;
        row.flags.push("exact_reference_suggestion");
      }
      const hash = digest({
        kind: row.kind,
        fields: row.fields,
        quote: row.evidence.quote,
      });
      if (seen.has(hash)) row.flags.push("possible_duplicate");
      seen.add(hash);
      await db.query(
        "INSERT INTO intake_rows(id,source_id,run_id,ordinal,kind,fields,raw,flags,evidence) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)",
        [
          randomUUID(),
          claim.id,
          claim.runId,
          ordinal,
          row.kind,
          row.fields,
          row.raw,
          JSON.stringify(row.flags),
          row.evidence,
        ],
      );
    }
    await db.query(
      "UPDATE intake_runs SET status='succeeded',profile=$2,metrics=$3,finished_at=now() WHERE id=$1",
      [claim.runId, bundle.chunks[0]?.profile ?? {}, bundle.metrics],
    );
    await db.query(
      "UPDATE intake_sources SET status='succeeded',progress=100,stage='review',error=null,lease_until=null,lease_token=null,updated_at=now() WHERE id=$1",
      [claim.id],
    );
    await intakeEvent(
      db,
      source.workspace,
      "worker",
      "intakeProcessed",
      { sourceId: claim.id, runId: claim.runId },
      {
        rows: normalized.length,
        segments: bundle.segments.length,
        metrics: bundle.metrics,
      },
    );
    return { rows: normalized.length, runId: claim.runId };
  });
}
export async function failIntake(pool: Pool, claim: Claim, error: string) {
  return intakeTransaction(pool, async (db) => {
    const source = await owned(db, claim);
    await db.query(
      "UPDATE intake_runs SET status='failed',error=$2,finished_at=now() WHERE id=$1",
      [claim.runId, error.slice(0, 1500)],
    );
    await db.query(
      "UPDATE intake_sources SET status='failed',stage='error',error=$2,lease_until=null,lease_token=null,updated_at=now() WHERE id=$1",
      [claim.id, error.slice(0, 1500)],
    );
    await intakeEvent(
      db,
      source.workspace,
      "worker",
      "intakeFailed",
      { sourceId: claim.id, runId: claim.runId },
      { error: error.slice(0, 1500) },
    );
  });
}
export async function controlIntake(
  pool: Pool,
  space: string,
  id: string,
  action: string,
  actor: string,
) {
  z.enum(["cancel", "retry"]).parse(action);
  return intakeTransaction(pool, async (db) => {
    const source = (
      await db.query(
        "SELECT * FROM intake_sources WHERE id=$1 AND workspace=$2 FOR UPDATE",
        [id, space],
      )
    ).rows[0];
    if (!source) throw intakeFail("Fuente inexistente en este espacio", 404);
    if (action === "cancel") {
      if (source.status === "cancelled") return { status: "cancelled" };
      if (!["queued", "running"].includes(source.status))
        throw intakeFail(
          "Sólo puedes cancelar una fuente pendiente o en proceso",
        );
      if (source.current_run)
        await db.query(
          "UPDATE intake_runs SET status='cancelled',finished_at=now() WHERE id=$1 AND status='running'",
          [source.current_run],
        );
      await db.query(
        "UPDATE intake_sources SET status='cancelled',stage='cancelled',lease_token=null,lease_until=null,updated_at=now() WHERE id=$1",
        [id],
      );
    } else {
      if (source.status === "running")
        throw intakeFail(
          "Cancela o espera la ejecución antes de reintentar",
          409,
        );
      if (source.status === "queued") return { status: "queued" };
      await db.query(
        "UPDATE intake_sources SET status='queued',progress=0,stage='queued',error=null,recoveries=0,current_run=null,lease_token=null,lease_until=null,updated_at=now() WHERE id=$1",
        [id],
      );
    }
    await intakeEvent(
      db,
      space,
      actor,
      action === "cancel" ? "intakeCancelled" : "intakeRetried",
      { sourceId: id },
      { previous: source.status },
    );
    return { status: action === "cancel" ? "cancelled" : "queued" };
  });
}
export const rowQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).max(1000000).default(0),
  query: z.string().max(200).default(""),
  status: z.enum(["all", "proposed", "applied", "rejected"]).default("all"),
});
export async function listIntakeRows(
  pool: Pool,
  space: string,
  id: string,
  input: unknown = {},
) {
  const options = rowQuerySchema.parse(input),
    params = [id, space, options.query, options.status];
  const where =
    "r.source_id=$1 AND s.workspace=$2 AND r.run_id=s.current_run AND ($3='' OR r.fields->>'description' ILIKE '%'||$3||'%' OR r.fields->>'reference' ILIKE '%'||$3||'%') AND ($4='all' OR r.status=$4)";
  const total = (
    await pool.query(
      `SELECT count(*)::int count FROM intake_rows r JOIN intake_sources s ON s.id=r.source_id WHERE ${where}`,
      params,
    )
  ).rows[0].count;
  const rows = (
    await pool.query(
      `SELECT r.* FROM intake_rows r JOIN intake_sources s ON s.id=r.source_id WHERE ${where} ORDER BY r.ordinal LIMIT $5 OFFSET $6`,
      [...params, options.limit, options.offset],
    )
  ).rows;
  return { total, rows, limit: options.limit, offset: options.offset };
}
export async function editIntakeRow(
  pool: Pool,
  space: string,
  id: string,
  revision: number,
  fields: unknown,
  actor: string,
  kind?: unknown,
) {
  const value = reviewedFieldsSchema.parse(fields);
  const classification =
    kind === undefined
      ? undefined
      : z.enum(["request", "quote", "other"]).parse(kind);
  return intakeTransaction(pool, async (db) => {
    const locked = (
      await db.query(
        "SELECT s.id FROM intake_sources s JOIN intake_rows r ON r.source_id=s.id WHERE r.id=$1 AND s.workspace=$2 FOR UPDATE OF s",
        [id, space],
      )
    ).rows[0];
    if (!locked) throw intakeFail("Fila inexistente en este espacio", 404);
    const row = (
      await db.query(
        "SELECT r.*,s.context,s.current_run FROM intake_rows r JOIN intake_sources s ON s.id=r.source_id WHERE r.id=$1 AND s.workspace=$2 FOR UPDATE OF r",
        [id, space],
      )
    ).rows[0];
    if (!row) throw intakeFail("Fila inexistente en este espacio", 404);
    if (
      row.revision !== revision ||
      row.run_id !== row.current_run ||
      row.status !== "proposed"
    )
      throw intakeFail(
        "La revisión cambió o la fila ya fue aplicada. Actualiza.",
        409,
      );
    const { state } = await intakeContext(db, space, row.context),
      request = state.requests.find((r) => r.id === row.context.requestId);
    if (
      value.matchedItemId &&
      !state.items.some(
        (i) =>
          i.id === value.matchedItemId &&
          i.otId === row.context.otId &&
          (!request || request.itemIds.includes(i.id)),
      )
    )
      throw intakeFail("Ítem ajeno al contexto");
    const updated = (
      await db.query(
        "UPDATE intake_rows SET fields=$2,kind=$3,revision=revision+1,updated_at=now() WHERE id=$1 RETURNING *",
        [id, value, classification ?? row.kind],
      )
    ).rows[0];
    await intakeEvent(
      db,
      space,
      actor,
      "intakeRowReviewed",
      { rowId: id, revision, before: row.fields, kind: row.kind },
      { revision: updated.revision, after: value, kind: updated.kind },
    );
    return updated;
  });
}
export async function changeIntakeRowStatus(
  pool: Pool,
  space: string,
  id: string,
  input: unknown,
  actor: string,
) {
  const value = z
    .object({
      revision: z.number().int().positive(),
      status: z.enum(["proposed", "rejected"]),
    })
    .strict()
    .parse(input);
  return intakeTransaction(pool, async (db) => {
    const source = (
      await db.query(
        "SELECT s.* FROM intake_sources s JOIN intake_rows r ON r.source_id=s.id WHERE r.id=$1 AND s.workspace=$2 FOR UPDATE OF s",
        [id, space],
      )
    ).rows[0];
    if (!source) throw intakeFail("Fila inexistente", 404);
    const row = (
      await db.query("SELECT * FROM intake_rows WHERE id=$1 FOR UPDATE", [id])
    ).rows[0];
    if (
      row.revision !== value.revision ||
      row.run_id !== source.current_run ||
      row.status === "applied"
    )
      throw intakeFail(
        "Cambió la revisión o la fila ya fue aplicada. Actualiza.",
        409,
      );
    const updated = (
      await db.query(
        "UPDATE intake_rows SET status=$2,revision=revision+1,updated_at=now() WHERE id=$1 RETURNING *",
        [id, value.status],
      )
    ).rows[0];
    await intakeEvent(
      db,
      space,
      actor,
      "intakeRowStatusChanged",
      { rowId: id, before: row.status, revision: row.revision },
      { status: value.status, revision: updated.revision },
    );
    return updated;
  });
}
export async function updateIntakeContext(
  pool: Pool,
  space: string,
  id: string,
  revision: number,
  input: unknown,
  actor: string,
) {
  return intakeTransaction(pool, async (db) => {
    const row = (
      await db.query(
        "SELECT * FROM intake_sources WHERE id=$1 AND workspace=$2 FOR UPDATE",
        [id, space],
      )
    ).rows[0];
    if (!row) throw intakeFail("Fuente inexistente", 404);
    if (row.revision !== revision || row.status === "running")
      throw intakeFail(
        "Cambió la revisión o la fuente se está procesando",
        409,
      );
    if (
      (
        await db.query(
          "SELECT 1 FROM intake_rows WHERE source_id=$1 AND status='applied' UNION ALL SELECT 1 FROM intake_links WHERE source_id=$1 LIMIT 1",
          [id],
        )
      ).rowCount
    )
      throw intakeFail(
        "La fuente ya tiene una respuesta registrada o filas aplicadas; su contexto se conserva",
      );
    const { context } = await intakeContext(db, space, input);
    const updated = (
      await db.query(
        `UPDATE intake_sources SET context=$2,revision=revision+1,updated_at=now() WHERE id=$1 RETURNING ${intakeSummaryColumns}`,
        [id, context],
      )
    ).rows[0];
    await intakeEvent(
      db,
      space,
      actor,
      "intakeContextChanged",
      { sourceId: id, before: row.context },
      { context, revision: updated.revision },
    );
    return updated;
  });
}
