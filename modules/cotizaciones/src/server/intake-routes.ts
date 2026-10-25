import type { FastifyInstance } from "fastify";
import type { Pool } from "pg";
import { z } from "zod";
import { Readable } from "node:stream";
import {
  intakeTextSchema,
  intakeContextSchema,
  reviewedFieldsSchema,
} from "../shared/intake-contract.js";
import {
  createIntake,
  intakeSummaryColumns,
  intakeFail,
  controlIntake,
  listIntakeRows,
  editIntakeRow,
  applyIntakeRows,
  registerIntakeResponse,
  updateIntakeContext,
  rowQuerySchema,
  reviewIntakeRows,
  changeIntakeRowStatus,
} from "./intake.js";

function detectFile(name: string, bytes: Buffer) {
  const ext = name.split(".").at(-1)?.toLowerCase(),
    head = bytes.subarray(0, 16),
    starts = (s: string) =>
      head.subarray(0, s.length).equals(Buffer.from(s, "binary"));
  let mime = "",
    allowed: string[] = [];
  if (starts("%PDF-")) {
    mime = "application/pdf";
    allowed = ["pdf"];
  } else if (
    head.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  ) {
    mime = "image/png";
    allowed = ["png"];
  } else if (head[0] === 255 && head[1] === 216 && head[2] === 255) {
    mime = "image/jpeg";
    allowed = ["jpg", "jpeg"];
  } else if (starts("RIFF") && head.subarray(8, 12).toString() === "WEBP") {
    mime = "image/webp";
    allowed = ["webp"];
  } else if (starts("RIFF") && head.subarray(8, 12).toString() === "WAVE") {
    mime = "audio/wav";
    allowed = ["wav"];
  } else if (starts("OggS")) {
    mime = "audio/ogg";
    allowed = ["ogg", "opus"];
  } else if (starts("ID3") || (head[0] === 255 && (head[1] & 224) === 224)) {
    mime = "audio/mpeg";
    allowed = ["mp3"];
  } else if (head.subarray(4, 8).toString() === "ftyp") {
    mime = ext === "m4a" ? "audio/mp4" : "video/mp4";
    allowed = ["m4a", "mp4", "mov"];
  } else if (head.subarray(0, 4).equals(Buffer.from([26, 69, 223, 163]))) {
    mime = "video/webm";
    allowed = ["webm", "mkv"];
  } else if (starts("PK\x03\x04")) {
    mime = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    allowed = ["xlsx"];
  } else if (["txt", "csv", "tsv"].includes(ext ?? "")) {
    try {
      new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch {
      throw intakeFail("El texto debe estar codificado en UTF-8");
    }
    if (bytes.includes(0))
      throw intakeFail("El contenido no es texto UTF-8 válido");
    mime =
      ext === "csv"
        ? "text/csv"
        : ext === "tsv"
          ? "text/tab-separated-values"
          : "text/plain";
    allowed = [ext!];
  }
  if (!mime || !allowed.includes(ext ?? ""))
    throw intakeFail(
      "Formato o contenido no reconocido. Usa PDF, imagen, audio/video o TXT/CSV/TSV/XLSX válidos.",
    );
  return mime;
}
export function registerIntakeRoutes(
  app: FastifyInstance,
  pool: Pool,
  guards: {
    space: (r: any) => string;
    write: (r: any) => void;
    actor: (r: any) => string;
  },
) {
  const sourceId = (req: any) => z.string().uuid().parse(req.params.id);
  async function source(req: any, bytes = false) {
    const result = (
      await pool.query(
        `SELECT ${intakeSummaryColumns}${bytes ? ",bytes" : ""} FROM intake_sources WHERE id=$1 AND workspace=$2`,
        [sourceId(req), guards.space(req)],
      )
    ).rows[0];
    if (!result) throw intakeFail("Fuente inexistente en este espacio", 404);
    const link = (
      await pool.query(
        "SELECT message_id FROM intake_links WHERE source_id=$1 LIMIT 1",
        [result.id],
      )
    ).rows[0];
    return { ...result, response_message_id: link?.message_id ?? null };
  }
  app.get("/api/:space/intakes", async (req) => {
    const q = z
      .object({
        limit: z.coerce.number().int().min(1).max(100).default(30),
        offset: z.coerce.number().int().min(0).max(1000000).default(0),
        status: z
          .enum([
            "all",
            "queued",
            "running",
            "succeeded",
            "failed",
            "cancelled",
          ])
          .default("all"),
      })
      .parse(req.query);
    const params = [guards.space(req), q.status];
    return {
      total: (
        await pool.query(
          "SELECT count(*)::int count FROM intake_sources WHERE workspace=$1 AND ($2='all' OR status=$2)",
          params,
        )
      ).rows[0].count,
      rows: (
        await pool.query(
          `SELECT ${intakeSummaryColumns} FROM intake_sources WHERE workspace=$1 AND ($2='all' OR status=$2) ORDER BY created_at DESC,id LIMIT $3 OFFSET $4`,
          [...params, q.limit, q.offset],
        )
      ).rows,
      ...q,
    };
  });
  app.post(
    "/api/:space/intakes/text",
    { bodyLimit: 2 * 1024 * 1024 },
    async (req, reply) => {
      guards.write(req);
      const value = intakeTextSchema.parse(req.body);
      return reply.code(201).send(
        await createIntake(pool, {
          space: guards.space(req),
          actor: guards.actor(req),
          title: value.title,
          filename: "entrada.txt",
          mime: "text/plain",
          bytes: Buffer.from(value.text, "utf8"),
          context: value.context,
          key: value.key,
        }),
      );
    },
  );
  app.post("/api/:space/intakes/file", async (req, reply) => {
    guards.write(req);
    const q = z
      .object({
        key: z.string().uuid(),
        title: z.string().trim().min(1).max(180),
        context: z.string().max(1000),
      })
      .parse(req.query);
    let context;
    try {
      context = intakeContextSchema.parse(JSON.parse(q.context));
    } catch {
      throw intakeFail("Contexto JSON inválido");
    }
    const file = await req.file({
      limits: { fileSize: 64 * 1024 * 1024, files: 1, fields: 0 },
    });
    if (!file) throw intakeFail("Adjunta un archivo");
    const bytes = await file.toBuffer(),
      name = file.filename
        .split(/[\\/]/)
        .at(-1)!
        .replace(/[\x00-\x1f]/g, "")
        .slice(0, 180);
    const mime = detectFile(name, bytes);
    return reply.code(201).send(
      await createIntake(pool, {
        space: guards.space(req),
        actor: guards.actor(req),
        title: q.title,
        filename: name,
        mime,
        bytes,
        context,
        key: q.key,
      }),
    );
  });
  app.get("/api/:space/intakes/:id", async (req) => source(req));
  app.get("/api/:space/intakes/:id/file", async (req, reply) => {
    const value = await source(req, true);
    const safe = encodeURIComponent(value.filename).replace(
      /['()*]/g,
      (c) => "%" + c.charCodeAt(0).toString(16),
    );
    return reply
      .type(value.mime)
      .header("Content-Disposition", `inline; filename*=UTF-8''${safe}`)
      .send(value.bytes);
  });
  app.post("/api/:space/intakes/:id/control", async (req) => {
    guards.write(req);
    const { action } = z
      .object({ action: z.enum(["cancel", "retry"]) })
      .strict()
      .parse(req.body);
    return controlIntake(
      pool,
      guards.space(req),
      sourceId(req),
      action,
      guards.actor(req),
    );
  });
  app.patch("/api/:space/intakes/:id/context", async (req) => {
    guards.write(req);
    const value = z
      .object({
        revision: z.number().int().positive(),
        context: intakeContextSchema,
      })
      .strict()
      .parse(req.body);
    return updateIntakeContext(
      pool,
      guards.space(req),
      sourceId(req),
      value.revision,
      value.context,
      guards.actor(req),
    );
  });
  app.get("/api/:space/intakes/:id/rows", async (req) => {
    await source(req);
    return listIntakeRows(pool, guards.space(req), sourceId(req), req.query);
  });
  app.patch("/api/:space/intake-rows/:rowId", async (req) => {
    guards.write(req);
    const value = z
      .object({
        revision: z.number().int().positive(),
        fields: reviewedFieldsSchema,
        kind: z.enum(["request", "quote", "other"]).optional(),
      })
      .strict()
      .parse(req.body);
    return editIntakeRow(
      pool,
      guards.space(req),
      z
        .string()
        .uuid()
        .parse((req.params as any).rowId),
      value.revision,
      value.fields,
      guards.actor(req),
      value.kind,
    );
  });
  app.post("/api/:space/intakes/:id/review", async (req) => {
    guards.write(req);
    return reviewIntakeRows(
      pool,
      guards.space(req),
      sourceId(req),
      req.body,
      guards.actor(req),
    );
  });
  app.post("/api/:space/intake-rows/:rowId/status", async (req) => {
    guards.write(req);
    return changeIntakeRowStatus(
      pool,
      guards.space(req),
      z
        .string()
        .uuid()
        .parse((req.params as any).rowId),
      req.body,
      guards.actor(req),
    );
  });
  app.post("/api/:space/intakes/:id/apply", async (req) => {
    guards.write(req);
    return applyIntakeRows(
      pool,
      guards.space(req),
      sourceId(req),
      req.body,
      guards.actor(req),
    );
  });
  app.post("/api/:space/intakes/:id/response", async (req) => {
    guards.write(req);
    return registerIntakeResponse(
      pool,
      guards.space(req),
      sourceId(req),
      req.body,
      guards.actor(req),
    );
  });
  app.get("/api/:space/intakes/:id/runs", async (req) => {
    await source(req);
    return (
      await pool.query(
        "SELECT r.*,(SELECT count(*)::int FROM intake_rows WHERE run_id=r.id) AS rows,(SELECT count(*)::int FROM intake_segments WHERE run_id=r.id) AS segments FROM intake_runs r WHERE source_id=$1 ORDER BY attempt DESC",
        [sourceId(req)],
      )
    ).rows;
  });
  app.get("/api/:space/intakes/:id/runs/:runId/segments", async (req) => {
    await source(req);
    const params = req.params as any,
      run = z.string().uuid().parse(params.runId),
      q = z
        .object({
          limit: z.coerce.number().int().min(1).max(100).default(20),
          offset: z.coerce.number().int().min(0).default(0),
        })
        .parse(req.query);
    return (
      await pool.query(
        'SELECT ordinal,text,page,start_ms AS "startMs",end_ms AS "endMs",method,confidence,metadata,preview IS NOT NULL AS "hasPreview" FROM intake_segments WHERE run_id=$1 AND EXISTS(SELECT 1 FROM intake_runs WHERE id=$1 AND source_id=$2) ORDER BY ordinal LIMIT $3 OFFSET $4',
        [run, sourceId(req), q.limit, q.offset],
      )
    ).rows;
  });
  app.get("/api/:space/intakes/:id/runs/:runId/trace", async (req) => {
    await source(req);
    const run = z
        .string()
        .uuid()
        .parse((req.params as any).runId),
      q = z
        .object({
          section: z.enum(["rows", "chunks", "calls"]).default("rows"),
          limit: z.coerce.number().int().min(1).max(20).default(10),
          offset: z.coerce.number().int().nonnegative().default(0),
        })
        .parse(req.query);
    if (
      !(
        await pool.query(
          "SELECT 1 FROM intake_runs WHERE id=$1 AND source_id=$2",
          [run, sourceId(req)],
        )
      ).rowCount
    )
      throw intakeFail("Ejecución ajena o inexistente", 404);
    const table = {
        rows: "intake_rows",
        chunks: "intake_chunks",
        calls: "intake_model_calls",
      }[q.section],
      order = q.section === "calls" ? "ordinal,attempt" : "ordinal",
      total = (
        await pool.query(
          `SELECT count(*)::int AS count FROM ${table} WHERE run_id=$1`,
          [run],
        )
      ).rows[0].count,
      rows = (
        await pool.query(
          `SELECT * FROM ${table} WHERE run_id=$1 ORDER BY ${order} LIMIT $2 OFFSET $3`,
          [run, q.limit, q.offset],
        )
      ).rows;
    return {
      runId: run,
      section: q.section,
      total,
      limit: q.limit,
      offset: q.offset,
      nextOffset:
        q.offset + rows.length < total ? q.offset + rows.length : null,
      rows,
    };
  });
  app.get(
    "/api/:space/intakes/:id/runs/:runId/segments/:ordinal/preview",
    async (req, reply) => {
      await source(req);
      const params = req.params as any,
        run = z.string().uuid().parse(params.runId),
        ordinal = z.coerce.number().int().nonnegative().parse(params.ordinal);
      const row = (
        await pool.query(
          "SELECT preview FROM intake_segments WHERE run_id=$1 AND ordinal=$2 AND EXISTS(SELECT 1 FROM intake_runs WHERE id=$1 AND source_id=$3)",
          [run, ordinal, sourceId(req)],
        )
      ).rows[0];
      if (!row?.preview) throw intakeFail("Vista de página no disponible", 404);
      return reply.type("image/png").send(row.preview);
    },
  );
  app.get("/api/:space/intakes/:id/export", async (req, reply) => {
    const value = await source(req),
      q = z
        .object({
          format: z.enum(["csv", "json"]).default("csv"),
          query: z.string().max(200).default(""),
          status: z
            .enum(["all", "proposed", "applied", "rejected"])
            .default("all"),
        })
        .parse(req.query);
    if (!value.current_run)
      throw intakeFail("Todavía no hay una ejecución para exportar");
    const escape = (v: unknown) => {
      let text =
        v === null || v === undefined
          ? ""
          : typeof v === "object"
            ? JSON.stringify(v)
            : String(v);
      if (/^[\s\x00-\x1f]*[=+\-@]/.test(text)) text = "'" + text;
      return '"' + text.replaceAll('"', '""') + '"';
    };
    async function* exportRows() {
      const db = await pool.connect();
      try {
        await db.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
        if (q.format === "csv")
          yield "\uFEFF" +
            [
              "fila",
              "estado",
              "tipo",
              "referencia",
              "descripción",
              "cantidad",
              "unidad",
              "precio_unitario",
              "moneda",
              "impuestos",
              "plazo_días",
              "vigencia",
              "lectura_revisada",
              "equivalencia_revisada",
              "ítem_vinculado",
              "evidencia",
              "fuente_id",
              "ejecución_id",
              "revisión",
            ]
              .map(escape)
              .join(";") +
            "\r\n";
        else
          yield '{"sourceId":' +
            JSON.stringify(value.id) +
            ',"runId":' +
            JSON.stringify(value.current_run) +
            ',"rows":[';
        let offset = 0,
          first = true;
        while (true) {
          const rows = (
            await db.query(
              "SELECT * FROM intake_rows WHERE source_id=$1 AND run_id=$2 AND ($3='' OR fields->>'description' ILIKE '%'||$3||'%' OR fields->>'reference' ILIKE '%'||$3||'%') AND ($4='all' OR status=$4) ORDER BY ordinal LIMIT 100 OFFSET $5",
              [value.id, value.current_run, q.query, q.status, offset],
            )
          ).rows;
          if (!rows.length) break;
          for (const row of rows) {
            if (q.format === "json") {
              yield (first ? "" : ",") + JSON.stringify(row);
              first = false;
            } else {
              const f = row.fields;
              yield [
                row.ordinal + 1,
                row.status,
                row.kind,
                f.reference,
                f.description,
                f.quantity,
                f.unit,
                f.unitPrice,
                f.currency,
                f.tax,
                f.leadDays,
                f.validUntil,
                f.readingReviewed,
                f.technicalReviewed,
                f.matchedItemId,
                row.evidence,
                value.id,
                row.run_id,
                row.revision,
              ]
                .map(escape)
                .join(";") + "\r\n";
            }
          }
          offset += rows.length;
        }
        if (q.format === "json") yield "]}";
      } finally {
        await db.query("ROLLBACK");
        db.release();
      }
    }
    return reply
      .type(q.format === "csv" ? "text/csv; charset=utf-8" : "application/json")
      .header(
        "Content-Disposition",
        `attachment; filename="HPI-entrada-${value.id}.${q.format}"`,
      )
      .send(Readable.from(exportRows()));
  });
}
