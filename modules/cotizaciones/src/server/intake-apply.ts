import type { Pool, PoolClient } from "pg";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { StateSchema, applyCommand, type State } from "../shared/domain.js";
import {
  reviewedFieldsSchema,
  blockers,
  normalizeUnit,
} from "../shared/intake-contract.js";
import { digest } from "./db.js";
import { intakeTransaction, intakeFail, intakeEvent } from "./intake.js";
export const applySchema = z
  .object({
    key: z.string().uuid(),
    revision: z.number().int().nonnegative(),
    sourceRevision: z.number().int().positive(),
    purpose: z.enum(["request", "quote"]),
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
  .strict();
function decimalNumber(value: string) {
  const n = Number(value),
    canonical = (s: string) =>
      s
        .replace(/^0+(?=\d)/, "")
        .replace(/(\.\d*?)0+$/, "$1")
        .replace(/\.$/, "");
  if (!Number.isFinite(n) || canonical(String(n)) !== canonical(value))
    throw intakeFail(
      "Decimal fuera de la precisión admitida por el registro; corrige o divide el valor",
    );
  return n;
}
// Una fuente conserva un único mensaje original al registrar respuesta o aplicar ofertas.
async function responseMessage(
  db: PoolClient,
  space: string,
  source: any,
  state: State,
  actor: string,
) {
  const targetId = source.context.requestId;
  const link = (
    await db.query(
      "SELECT message_id FROM intake_links WHERE source_id=$1 AND request_id=$2",
      [source.id, targetId],
    )
  ).rows[0];
  if (link)
    return { state, messageId: link.message_id as string, created: false };
  const texts = source.current_run
    ? (
        await db.query(
          "SELECT text FROM intake_segments WHERE run_id=$1 ORDER BY ordinal",
          [source.current_run],
        )
      ).rows
        .map((r) => r.text)
        .join("\n")
    : "";
  const text =
    texts ||
    (source.mime === "text/plain"
      ? source.bytes.toString("utf8")
      : "Consulta el original adjunto; la lectura automática no acredita su contenido.");
  const registeredAt = new Date().toISOString();
  const note = `Fuente importada: ${source.filename}\nSHA-256: ${source.sha256}\nFuente de Entradas: ${source.id}\nFecha del registro en HPI: ${registeredAt} (no acredita la fecha real de recepción del proveedor).\n`;
  const next = applyCommand(state, {
    type: "message",
    requestId: targetId,
    channel: source.context.originChannel ?? "manual",
    receivedAt: registeredAt,
    text:
      note +
      (text.length > 44000
        ? "Extracto; texto completo y evidencia en Entradas y archivo adjunto.\n" +
          text.slice(0, 44000)
        : text),
  });
  const messageId = next.messages.at(-1)!.id;
  await db.query("INSERT INTO intake_links VALUES($1,$2,$3)", [
    source.id,
    targetId,
    messageId,
  ]);
  await db.query(
    "INSERT INTO attachments(id,workspace,source_id,name,mime,size,sha256,bytes,actor) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)",
    [
      randomUUID(),
      space,
      messageId,
      source.filename,
      source.mime,
      source.size,
      source.sha256,
      source.bytes,
      actor,
    ],
  );
  return { state: next, messageId, created: true };
}

export async function registerIntakeResponse(
  pool: Pool,
  space: string,
  id: string,
  input: unknown,
  actor: string,
) {
  const request = applySchema
    .pick({ key: true, revision: true, sourceRevision: true })
    .parse(input);
  const hash = digest({ operation: "response", sourceId: id, ...request });
  return intakeTransaction(pool, async (db) => {
    const workspace = (
      await db.query("SELECT * FROM workspaces WHERE name=$1 FOR UPDATE", [
        space,
      ])
    ).rows[0];
    if (!workspace) throw intakeFail("Espacio inexistente", 404);
    const old = (
      await db.query(
        "SELECT * FROM intake_applies WHERE workspace=$1 AND key=$2",
        [space, request.key],
      )
    ).rows[0];
    if (old) {
      if (old.input_hash !== hash)
        throw intakeFail("Clave de idempotencia reutilizada", 409);
      return old.result;
    }
    const source = (
      await db.query(
        "SELECT * FROM intake_sources WHERE id=$1 AND workspace=$2 FOR UPDATE",
        [id, space],
      )
    ).rows[0];
    if (!source) throw intakeFail("Fuente inexistente en este espacio", 404);
    if (
      source.revision !== request.sourceRevision ||
      workspace.revision !== request.revision
    )
      throw intakeFail(
        "Cambió la revisión de fuente o trabajo. Actualiza.",
        409,
      );
    if (!["succeeded", "failed"].includes(source.status))
      throw intakeFail(
        "Espera a que termine el procesamiento antes de registrar la respuesta",
      );
    const before = StateSchema.parse(workspace.payload);
    const context = source.context;
    if (
      context.purpose !== "quote" ||
      !context.otId ||
      !before.requests.some(
        (r) => r.id === context.requestId && r.otId === context.otId,
      )
    )
      throw intakeFail(
        "Guarda el contexto como respuesta/cotización con una OT y solicitud válidas",
      );
    const linked = await responseMessage(db, space, source, before, actor);
    const revision = workspace.revision + (linked.created ? 1 : 0);
    const result = { messageId: linked.messageId, revision, registered: true };
    if (linked.created) {
      const snapshotHash = digest(linked.state);
      await db.query(
        "UPDATE workspaces SET revision=$2,payload=$3 WHERE name=$1",
        [space, revision, linked.state],
      );
      await db.query(
        "INSERT INTO snapshots(workspace,revision,payload,hash) VALUES($1,$2,$3,$4)",
        [space, revision, linked.state, snapshotHash],
      );
      await intakeEvent(
        db,
        space,
        actor,
        "intakeResponseRegistered",
        { sourceId: id, context, sourceRevision: request.sourceRevision },
        { ...result, snapshotHash },
      );
    }
    await db.query("INSERT INTO intake_applies VALUES($1,$2,$3,$4)", [
      space,
      request.key,
      hash,
      result,
    ]);
    return result;
  });
}
export async function applyIntakeRows(
  pool: Pool,
  space: string,
  id: string,
  input: unknown,
  actor: string,
) {
  const request = applySchema.parse(input);
  if (new Set(request.rows.map((r) => r.id)).size !== request.rows.length)
    throw intakeFail("Filas repetidas");
  return intakeTransaction(pool, async (db) => {
    const workspace = (
      await db.query("SELECT * FROM workspaces WHERE name=$1 FOR UPDATE", [
        space,
      ])
    ).rows[0];
    if (!workspace) throw intakeFail("Espacio inexistente");
    const old = (
      await db.query(
        "SELECT * FROM intake_applies WHERE workspace=$1 AND key=$2",
        [space, request.key],
      )
    ).rows[0];
    if (old) {
      if (old.input_hash !== digest({ sourceId: id, ...request }))
        throw intakeFail("Clave de idempotencia reutilizada", 409);
      return old.result;
    }
    const source = (
      await db.query(
        "SELECT * FROM intake_sources WHERE id=$1 AND workspace=$2 FOR UPDATE",
        [id, space],
      )
    ).rows[0];
    if (!source) throw intakeFail("Fuente inexistente en este espacio", 404);
    if (
      source.status !== "succeeded" ||
      source.revision !== request.sourceRevision ||
      workspace.revision !== request.revision
    )
      throw intakeFail(
        "Cambió la revisión de fuente o trabajo. Actualiza.",
        409,
      );
    let state = StateSchema.parse(workspace.payload);
    const context = source.context,
      target = state.requests.find((r) => r.id === context.requestId);
    if (!context.otId || !state.ots.some((o) => o.id === context.otId))
      throw intakeFail("Asigna una OT al contexto antes de aplicar");
    if (
      request.purpose === "quote" &&
      (!target || target.otId !== context.otId)
    )
      throw intakeFail("Asigna una solicitud válida al contexto");
    const rows = (
      await db.query(
        "SELECT * FROM intake_rows WHERE id=ANY($1::uuid[]) AND source_id=$2 AND run_id=$3 ORDER BY ordinal FOR UPDATE",
        [request.rows.map((r) => r.id), id, source.current_run],
      )
    ).rows;
    if (rows.length !== request.rows.length)
      throw intakeFail("Filas ajenas a esta ejecución");
    const targets = new Set<string>();
    for (const row of rows) {
      if (
        row.status !== "proposed" ||
        row.revision !== request.rows.find((r) => r.id === row.id)!.revision
      )
        throw intakeFail("Cambió la revisión de una fila. Actualiza.", 409);
      if (row.kind !== request.purpose)
        throw intakeFail(
          "La clasificación de la fila no coincide con el tipo de aplicación",
        );
      const fields = reviewedFieldsSchema.parse(row.fields),
        errors = blockers(fields, request.purpose, target?.itemIds ?? []);
      if (errors.length)
        throw intakeFail(`Fila ${row.ordinal + 1}: ${errors.join("; ")}`);
      if (request.purpose === "quote") {
        if (targets.has(fields.matchedItemId!))
          throw intakeFail(
            "Dos filas apuntan al mismo ítem; revisa las alternativas por separado",
          );
        targets.add(fields.matchedItemId!);
        const item = state.items.find((i) => i.id === fields.matchedItemId)!;
        if (normalizeUnit(item.unit) !== normalizeUnit(fields.unit))
          throw intakeFail(
            "La unidad de la oferta difiere de la necesidad; revisa su conversión",
          );
      }
    }
    let messageId: string | null = null;
    if (request.purpose === "quote") {
      const linked = await responseMessage(db, space, source, state, actor);
      state = linked.state;
      messageId = linked.messageId;
    }
    const results = [];
    for (const row of rows) {
      const fields = reviewedFieldsSchema.parse(row.fields);
      let result;
      if (request.purpose === "request") {
        state = applyCommand(state, {
          type: "item",
          otId: context.otId,
          code: fields.reference ?? `ING-${id.slice(0, 8)}-${row.ordinal + 1}`,
          description: fields.description,
          quantity: decimalNumber(fields.quantity!),
          unit: fields.unit!,
        });
        result = { itemId: state.items.at(-1)!.id };
      } else {
        state = applyCommand(state, {
          type: "offer",
          requestId: target!.id,
          sourceId: messageId!,
          itemId: fields.matchedItemId!,
          quantity: decimalNumber(fields.quantity!),
          unitPrice: decimalNumber(fields.unitPrice!),
          currency: fields.currency!,
          leadDays: fields.leadDays!,
          validUntil: fields.validUntil!,
          tax: fields.tax,
          reviewed: fields.technicalReviewed,
        });
        result = { offerId: state.offers.at(-1)!.id, sourceId: messageId };
      }
      await db.query(
        "UPDATE intake_rows SET status='applied',applied_result=$2,revision=revision+1,updated_at=now() WHERE id=$1",
        [row.id, result],
      );
      results.push({ rowId: row.id, ...result });
    }
    const revision = workspace.revision + 1,
      snapshotHash = digest(state),
      result = { applied: rows.length, revision, rows: results };
    await db.query(
      "UPDATE workspaces SET revision=$2,payload=$3 WHERE name=$1",
      [space, revision, state],
    );
    await db.query(
      "INSERT INTO snapshots(workspace,revision,payload,hash) VALUES($1,$2,$3,$4)",
      [space, revision, state, snapshotHash],
    );
    await intakeEvent(
      db,
      space,
      actor,
      "intakeApplied",
      {
        sourceId: id,
        runId: source.current_run,
        purpose: request.purpose,
        rows: request.rows,
      },
      { ...result, snapshotHash },
    );
    await db.query("INSERT INTO intake_applies VALUES($1,$2,$3,$4)", [
      space,
      request.key,
      digest({ sourceId: id, ...request }),
      result,
    ]);
    return result;
  });
}
