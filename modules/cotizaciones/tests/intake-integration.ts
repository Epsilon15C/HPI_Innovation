import { test } from "node:test";
import assert from "node:assert/strict";
import { Pool } from "pg";
import { randomUUID, createHash } from "node:crypto";
import { migrate, execute, readState } from "../src/server/db.js";
import { buildApp } from "../src/server/app.js";
import { hashPassword } from "../src/server/auth.js";
import {
  migrateIntake,
  createIntake,
  claimIntake,
  heartbeatIntake,
  publishIntake,
  controlIntake,
  listIntakeRows,
  editIntakeRow,
  applyIntakeRows,
  reviewIntakeRows,
} from "../src/server/intake.js";
const connection = process.env.TEST_DATABASE_URL;
if (!connection || new URL(connection).pathname !== "/hpi_quotes_test")
  throw Error("Sólo base desechable hpi_quotes_test");
const pool = new Pool({ connectionString: connection, max: 5 });
await pool.query("DROP SCHEMA public CASCADE; CREATE SCHEMA public");
await migrate(pool);
await migrateIntake(pool);
const actor = "prueba-intake";
async function command(c: any) {
  const current = await readState(pool, "work");
  await execute(pool, "work", actor, randomUUID(), current.revision, c);
}
await command({
  type: "ot",
  code: "OT-ING",
  client: "Cliente ficticio",
  owner: "Ventas",
  neededAt: "2026-12-01",
});
let s = (await readState(pool, "work")).state;
await command({
  type: "supplier",
  name: "Proveedor ficticio",
  contact: "Pruebas",
  channel: "manual",
});
await command({
  type: "item",
  otId: s.ots[0].id,
  code: "SEL-1",
  description: "Sello",
  quantity: 2,
  unit: "und",
});
s = (await readState(pool, "work")).state;
await command({
  type: "request",
  otId: s.ots[0].id,
  supplierId: s.suppliers[0].id,
  itemIds: [s.items[0].id],
  dueAt: "2026-11-01T15:00:00Z",
});
s = (await readState(pool, "work")).state;
const context = {
  purpose: "quote",
  otId: s.ots[0].id,
  requestId: s.requests[0].id,
  language: "es",
};
const raw = (n = 1) => ({
  reference: n === 1 ? "SEL-1" : `REF-${n}`,
  description: `Sello ${n}`,
  quantity_raw: "2",
  unit_raw: "und",
  unit_price_raw: "0",
  currency: "PEN",
  tax: "incluido",
  lead_days: 0,
  valid_until: "2026-12-01",
  category: "repuesto",
  segment: n - 1,
  quote: `SELLO ${n}: ${n === 1 ? "SEL-1" : `REF-${n}`} 2 und 0 PEN`,
  confidence: 0.95,
});
const bundle = (count = 1) => ({
  segments: Array.from({ length: count }, (_, n) => ({
    ordinal: n,
    text: raw(n + 1).quote,
    page: null,
    startMs: null,
    endMs: null,
    method: "text",
    confidence: null,
    previewBase64: null,
    metadata: {},
  })),
  chunks: Array.from({ length: Math.ceil(count / 50) }, (_, n) => ({
    ordinal: n,
    inputHash: createHash("sha256").update(`chunk${n}`).digest("hex"),
    profile: { model: "fixture-contract", synthetic: true },
    output: {
      document_kind: "quote",
      warnings: [],
      rows: Array.from({ length: Math.min(50, count - n * 50) }, (_, k) =>
        raw(n * 50 + k + 1),
      ),
    },
  })),
  metrics: { synthetic: true },
});
const input = (extra: any = {}) => ({
  space: "work",
  actor,
  title: "Oferta ficticia",
  filename: "oferta.txt",
  mime: "text/plain",
  bytes: Buffer.from("Oferta sintética"),
  context,
  key: randomUUID(),
  ...extra,
});
let job: any, claim: any, scaleId: string;
await test("R21 entrada conserva hash y clave idempotente sin duplicar", async () => {
  const value = input();
  job = await createIntake(pool, value);
  assert.equal(job.status, "queued");
  assert.equal(
    job.sha256,
    createHash("sha256").update(value.bytes).digest("hex"),
  );
  assert.equal((await createIntake(pool, value)).id, job.id);
  await assert.rejects(
    () => createIntake(pool, { ...value, bytes: Buffer.from("diferente") }),
    /idempotencia/i,
  );
  await assert.rejects(
    () =>
      createIntake(
        pool,
        input({ context: { ...context, otId: randomUUID() } }),
      ),
    /OT|contexto/i,
  );
});
await test("R22 dos workers no reclaman el mismo trabajo; lease vencido rechaza resultados", async () => {
  const claims = await Promise.all([claimIntake(pool), claimIntake(pool)]);
  assert.equal(claims.filter(Boolean).length, 1);
  const first = claims.find(Boolean);
  assert.ok(first);
  await pool.query(
    "UPDATE intake_sources SET lease_until=now()-interval '1 second' WHERE id=$1",
    [job.id],
  );
  claim = await claimIntake(pool);
  assert.notEqual(claim.runId, first.runId);
  assert.equal(await heartbeatIntake(pool, first, 10, "lectura"), false);
  await assert.rejects(
    () => publishIntake(pool, first, bundle()),
    /lease|ejecución/i,
  );
  assert.equal(await heartbeatIntake(pool, claim, 20, "lectura"), true);
  const runs = (
    await pool.query(
      "SELECT status FROM intake_runs WHERE source_id=$1 ORDER BY attempt",
      [job.id],
    )
  ).rows;
  assert.deepEqual(
    runs.map((r) => r.status),
    ["abandoned", "running"],
  );
});
await test("R26 cita inventada no publica filas; lectura y equivalencia empiezan sin aprobar", async () => {
  const bad = bundle();
  bad.chunks[0].output.rows[0].quote = "Cita inexistente";
  await assert.rejects(() => publishIntake(pool, claim, bad), /cita/i);
  await publishIntake(pool, claim, bundle());
  const result = await listIntakeRows(pool, "work", job.id);
  assert.equal(result.total, 1);
  assert.equal(result.rows[0].fields.readingReviewed, false);
  assert.equal(result.rows[0].fields.technicalReviewed, false);
  assert.equal(result.rows[0].fields.unitPrice, "0");
  assert.equal(result.rows[0].fields.matchedItemId, s.items[0].id);
});
await test("R29 revisión obsoleta y fila de otro espacio rechazadas", async () => {
  const row = (await listIntakeRows(pool, "work", job.id)).rows[0];
  await assert.rejects(
    () => editIntakeRow(pool, "demo", row.id, row.revision, row.fields, actor),
    /fila|espacio/i,
  );
  const fields = { ...row.fields, readingReviewed: true };
  const edited = await editIntakeRow(
    pool,
    "work",
    row.id,
    row.revision,
    fields,
    actor,
  );
  assert.equal(edited.revision, 2);
  await assert.rejects(
    () => editIntakeRow(pool, "work", row.id, 1, fields, actor),
    /revisión|Actualiza/i,
  );
});
await test("R30 rechaza faltantes, filas ajenas, revisión vieja y pérdida de precisión sin mutación parcial", async () => {
  let row = (await listIntakeRows(pool, "work", job.id)).rows[0];
  const original = row.fields,
    current = await readState(pool, "work");
  const body = () => ({
    key: randomUUID(),
    revision: current.revision,
    sourceRevision: job.revision,
    purpose: "quote",
    rows: [{ id: row.id, revision: row.revision }],
  });
  await assert.rejects(
    () =>
      applyIntakeRows(
        pool,
        "work",
        job.id,
        { ...body(), revision: current.revision - 1 },
        actor,
      ),
    /revisión|Actualiza/i,
  );
  await assert.rejects(
    () =>
      applyIntakeRows(
        pool,
        "work",
        job.id,
        { ...body(), rows: [{ id: randomUUID(), revision: 1 }] },
        actor,
      ),
    /ajenas/i,
  );
  for (const fields of [
    { ...original, quantity: "0" },
    { ...original, unitPrice: null },
    { ...original, unit: "kg" },
    { ...original, unitPrice: "999999999999.999999" },
  ]) {
    row = await editIntakeRow(
      pool,
      "work",
      row.id,
      row.revision,
      fields,
      actor,
    );
    await assert.rejects(
      () => applyIntakeRows(pool, "work", job.id, body(), actor),
      /Cantidad|Precio|unidad|precisión/i,
    );
    assert.deepEqual(await readState(pool, "work"), current);
    assert.equal(
      (await pool.query("SELECT count(*)::int count FROM attachments")).rows[0]
        .count,
      0,
    );
  }
  await editIntakeRow(pool, "work", row.id, row.revision, original, actor);
});
await test("R30 aplicación transaccional, cero real, revisión técnica separada y reintento idempotente", async () => {
  const row = (await listIntakeRows(pool, "work", job.id)).rows[0],
    current = await readState(pool, "work");
  const application = {
    key: randomUUID(),
    revision: current.revision,
    sourceRevision: job.revision,
    purpose: "quote",
    rows: [{ id: row.id, revision: row.revision }],
  };
  const result = await applyIntakeRows(
    pool,
    "work",
    job.id,
    application,
    actor,
  );
  assert.equal(result.applied, 1);
  assert.deepEqual(
    await applyIntakeRows(pool, "work", job.id, application, actor),
    result,
  );
  const after = await readState(pool, "work");
  assert.equal(after.revision, current.revision + 1);
  assert.equal(after.state.offers.at(-1)?.unitPrice, 0);
  assert.equal(after.state.offers.at(-1)?.reviewed, false);
  assert.equal(
    (
      await pool.query(
        "SELECT count(*)::int count FROM events WHERE action='intakeApplied'",
      )
    ).rows[0].count,
    1,
  );
});
await test("R22 cancelación no acepta publicación y reintento conserva historial", async () => {
  const next = await createIntake(pool, input());
  const active = await claimIntake(pool);
  assert.ok(active);
  await controlIntake(pool, "work", next.id, "cancel", actor);
  await assert.rejects(
    () => publishIntake(pool, active, bundle()),
    /lease|ejecución/i,
  );
  await controlIntake(pool, "work", next.id, "retry", actor);
  const retry = await claimIntake(pool);
  assert.ok(retry);
  assert.notEqual(retry.runId, active.runId);
  await publishIntake(pool, retry, bundle());
  assert.equal(
    (
      await pool.query(
        "SELECT count(*)::int count FROM intake_runs WHERE source_id=$1",
        [next.id],
      )
    ).rows[0].count,
    2,
  );
});
await test("R28 quinientas filas persisten y se paginan sin perder identidad ni cargar todo", async () => {
  const next = await createIntake(pool, input());
  scaleId = next.id;
  const active = await claimIntake(pool);
  assert.ok(active);
  await publishIntake(pool, active, bundle(500));
  const ids = new Set<string>();
  for (let offset = 0; offset < 500; offset += 100) {
    const page = await listIntakeRows(pool, "work", next.id, {
      offset,
      limit: 100,
    });
    assert.equal(page.total, 500);
    assert.equal(page.rows.length, 100);
    page.rows.forEach((r: any) => ids.add(r.id));
  }
  assert.equal(ids.size, 500);
  const filtered = await listIntakeRows(pool, "work", next.id, {
    query: "REF-499",
    limit: 20,
  });
  assert.equal(filtered.total, 1);
  assert.equal((await listIntakeRows(pool, "demo", next.id)).total, 0);
});
await test("R29 validación de lectura por lote es atómica y no aprueba equivalencia técnica", async () => {
  const page = await listIntakeRows(pool, "work", scaleId, { limit: 100 });
  const body = {
    sourceRevision: 1,
    readingReviewed: true,
    rows: page.rows.map((r: any) => ({ id: r.id, revision: r.revision })),
  };
  const stale = structuredClone(body);
  stale.rows[99].revision = 99;
  await assert.rejects(
    () => reviewIntakeRows(pool, "work", scaleId, stale, actor),
    /revisión|Actualiza/i,
  );
  assert.ok(
    (await listIntakeRows(pool, "work", scaleId, { limit: 100 })).rows.every(
      (r: any) => !r.fields.readingReviewed,
    ),
  );
  const reviewed = await reviewIntakeRows(pool, "work", scaleId, body, actor);
  assert.equal(reviewed.rows.length, 100);
  const after = await listIntakeRows(pool, "work", scaleId, { limit: 100 });
  assert.ok(
    after.rows.every(
      (r: any) =>
        r.fields.readingReviewed &&
        !r.fields.technicalReviewed &&
        r.revision === 2,
    ),
  );
});
await test("R21/R31 API de entradas requiere sesión y permite lectura sin conceder escritura", async () => {
  const app = await buildApp(pool);
  await app.ready();
  const cookies: Record<string, string> = {};
  for (const role of ["sales", "viewer"]) {
    const id = randomUUID(),
      token = randomUUID();
    await pool.query(
      "INSERT INTO users(id,username,name,role,password_hash,must_change) VALUES($1,$2,$2,$3,$4,false)",
      [
        id,
        `intake-${role}`,
        role,
        hashPassword("TEST-sólo-base-desechable-2026"),
      ],
    );
    await pool.query(
      "INSERT INTO sessions VALUES($1,$2,now()+interval '5 minutes')",
      [createHash("sha256").update(token).digest("hex"), id],
    );
    cookies[role] = `hpi_quotes=${token}`;
  }
  assert.equal(
    (await app.inject({ method: "GET", url: "/api/work/intakes" })).statusCode,
    401,
  );
  const payload = {
    title: "Texto de prueba",
    text: "SEL-1: 2 und a 0 PEN",
    context,
    key: randomUUID(),
  };
  assert.equal(
    (
      await app.inject({
        method: "POST",
        url: "/api/work/intakes/text",
        headers: { cookie: cookies.viewer },
        payload,
      })
    ).statusCode,
    403,
  );
  const created = await app.inject({
    method: "POST",
    url: "/api/work/intakes/text",
    headers: { cookie: cookies.sales },
    payload,
  });
  assert.equal(created.statusCode, 201, created.body);
  const id = created.json().id;
  assert.equal(
    (
      await app.inject({
        method: "GET",
        url: `/api/work/intakes/${id}`,
        headers: { cookie: cookies.viewer },
      })
    ).statusCode,
    200,
  );
  assert.equal(
    (
      await app.inject({
        method: "GET",
        url: `/api/demo/intakes/${id}`,
        headers: { cookie: cookies.sales },
      })
    ).statusCode,
    404,
  );
  assert.equal(
    (
      await app.inject({
        method: "GET",
        url: `/api/work/intakes/${id}/rows?limit=101`,
        headers: { cookie: cookies.sales },
      })
    ).statusCode,
    422,
  );
  const file = await app.inject({
    method: "GET",
    url: `/api/work/intakes/${id}/file`,
    headers: { cookie: cookies.sales },
  });
  assert.equal(file.body, payload.text);
  assert.match(String(file.headers["content-type"]), /text\/plain/);
  const boundary = "hpi-boundary-test";
  const bytes = Buffer.from(
    `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="documento.pdf"\r\nContent-Type: application/pdf\r\n\r\nESTO NO ES PDF\r\n--${boundary}--\r\n`,
  );
  const query = new URLSearchParams({
    key: randomUUID(),
    context: JSON.stringify(context),
    title: "Archivo falso",
  });
  const upload = await app.inject({
    method: "POST",
    url: `/api/work/intakes/file?${query}`,
    headers: {
      cookie: cookies.sales,
      "content-type": `multipart/form-data; boundary=${boundary}`,
    },
    payload: bytes,
  });
  assert.equal(upload.statusCode, 422, upload.body);
  await app.close();
});
await pool.end();
