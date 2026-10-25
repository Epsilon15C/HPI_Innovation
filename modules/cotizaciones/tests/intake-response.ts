// Regresión PostgreSQL no destructiva: todo queda dentro de un ROLLBACK.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Pool } from "pg";
import { randomUUID, createHash } from "node:crypto";
import { buildApp } from "../src/server/app.js";
import { emptyState, applyCommand } from "../src/shared/domain.js";
import { requestSummary } from "../src/shared/presentation.js";
import {
  createIntake,
  applyIntakeRows,
  updateIntakeContext,
} from "../src/server/intake.js";
import { readState } from "../src/server/db.js";

const connection = process.env.TEST_DATABASE_URL;
if (!connection || new URL(connection).pathname !== "/hpi_quotes_test")
  throw Error("Sólo hpi_quotes_test; nunca trabajo");
const actual = new Pool({ connectionString: connection, max: 1 });
const db = await actual.connect();
// Las transacciones de producción pasan por savepoints dentro del rollback del test.
const query = (sql: string, values?: any[]) =>
  db.query(
    sql === "BEGIN"
      ? "SAVEPOINT response_test"
      : sql === "COMMIT"
        ? "RELEASE SAVEPOINT response_test"
        : sql === "ROLLBACK"
          ? "ROLLBACK TO SAVEPOINT response_test"
          : sql,
    values,
  );
const pool = {
  query,
  connect: async () => ({ query, release() {} }),
} as unknown as Pool;
await db.query("BEGIN");
let app: Awaited<ReturnType<typeof buildApp>> | undefined;
try {
  app = await buildApp(pool);
  await app.ready();
  let state = emptyState();
  for (const command of [
    {
      type: "ot",
      code: "OT-RESPUESTA-QA",
      client: "Ficticio",
      owner: "Ventas",
      neededAt: "2026-12-01",
    },
    {
      type: "supplier",
      name: "Proveedor ficticio QA",
      contact: "Prueba",
      channel: "whatsapp",
    },
  ])
    state = applyCommand(state, command);
  state = applyCommand(state, {
    type: "item",
    otId: state.ots[0].id,
    code: "SEL-1",
    description: "Sello",
    quantity: 2,
    unit: "und",
  });
  state = applyCommand(state, {
    type: "request",
    otId: state.ots[0].id,
    supplierId: state.suppliers[0].id,
    itemIds: [state.items[0].id],
    dueAt: "2026-12-01T15:00:00Z",
  });
  await db.query(
    "UPDATE workspaces SET payload=$1,revision=revision+10000 WHERE name='work'",
    [state],
  );
  const context = {
    purpose: "quote",
    otId: state.ots[0].id,
    requestId: state.requests[0].id,
    language: "es",
    originChannel: "whatsapp",
  };
  const text = "SEL-1: no disponible. No cotizamos este repuesto.";
  const source = await createIntake(pool, {
    space: "work",
    actor: "fixture-response",
    title: "Respuesta sin precio QA",
    filename: "respuesta.txt",
    mime: "text/plain",
    bytes: Buffer.from(text),
    context,
    key: randomUUID(),
  });
  await db.query("UPDATE intake_sources SET status='succeeded' WHERE id=$1", [
    source.id,
  ]);
  const cookies: Record<string, string> = {};
  for (const role of ["sales", "viewer"]) {
    const fixture = (
      await db.query(
        "SELECT id FROM users WHERE username=$1 AND role=$2 AND must_change=false",
        [`intake-${role}`, role],
      )
    ).rows[0];
    assert.ok(fixture, "Usar sólo los usuarios existentes de QA");
    const token = randomUUID();
    await db.query(
      "INSERT INTO sessions VALUES($1,$2,now()+interval '5 minutes')",
      [createHash("sha256").update(token).digest("hex"), fixture.id],
    );
    cookies[role] = `hpi_quotes=${token}`;
  }
  const workspace = await readState(pool, "work");
  const payload = {
    key: randomUUID(),
    revision: workspace.revision,
    sourceRevision: source.revision,
  };
  const post = (body = payload, space = "work", role = "sales") =>
    app!.inject({
      method: "POST",
      url: `/api/${space}/intakes/${source.id}/response`,
      headers: { cookie: cookies[role] },
      payload: body,
    });
  await test("R27/R30 registrar original sin precios cambia respuesta, conserva faltantes y no crea ofertas", async () => {
    const response = await post();
    assert.equal(response.statusCode, 200, response.body);
    const result = response.json();
    const after = await readState(pool, "work");
    assert.equal(after.state.messages.length, 1);
    assert.equal(after.state.offers.length, 0);
    assert.equal(after.revision, workspace.revision + 1);
    assert.equal(
      requestSummary(after.state, context.requestId).label,
      "Respuesta sin oferta",
    );
    assert.equal(requestSummary(after.state, context.requestId).covered, 0);
    assert.equal(after.state.messages[0].channel, "whatsapp");
    assert.match(after.state.messages[0].text, /Fecha del registro en HPI/);
    assert.ok(after.state.messages[0].text.includes(text));
    const attached = (
      await db.query("SELECT * FROM attachments WHERE source_id=$1", [
        result.messageId,
      ])
    ).rows;
    assert.equal(attached.length, 1);
    assert.equal(attached[0].sha256, source.sha256);
    assert.deepEqual(attached[0].bytes, Buffer.from(text));
    assert.deepEqual((await post()).json(), result, "Replay idéntico");
    const repeated = await post({
      ...payload,
      key: randomUUID(),
      revision: after.revision,
    });
    assert.equal(repeated.statusCode, 200, repeated.body);
    assert.equal(repeated.json().messageId, result.messageId);
    assert.equal(
      (await readState(pool, "work")).revision,
      after.revision,
      "Otra clave no crea otro snapshot ni mensaje",
    );
    await assert.rejects(
      () =>
        updateIntakeContext(
          pool,
          "work",
          source.id,
          source.revision,
          { ...context, requestId: null },
          "fixture-response",
        ),
      /contexto.*conserva|registrada/i,
    );
    const audit = (
      await db.query(
        "SELECT * FROM events WHERE action='intakeResponseRegistered' AND input->>'sourceId'=$1",
        [source.id],
      )
    ).rows;
    assert.equal(audit.length, 1);
    assert.equal(audit[0].actor, "intake-sales");
  });
  await test("R30/R31 no permite escritura de lectura, espacio ajeno, revisión vieja ni reutilizar clave", async () => {
    assert.equal((await post(payload, "work", "viewer")).statusCode, 403);
    assert.equal((await post(payload, "demo")).statusCode, 404);
    assert.equal(
      (await post({ ...payload, key: randomUUID(), sourceRevision: 99 }))
        .statusCode,
      409,
    );
    assert.equal((await post({ ...payload, revision: 99 })).statusCode, 409);
    assert.equal(
      (
        await app!.inject({
          method: "POST",
          url: `/api/work/intakes/${source.id}/response`,
          payload,
        })
      ).statusCode,
      401,
    );
  });
  await test("R30 aplicar oferta después reutiliza mensaje/adjunto confirmado sin aprobar técnica", async () => {
    // Otra fuente: respuesta parcial con una oferta explícita, aún no aplicada.
    const quoted = await createIntake(pool, {
      space: "work",
      actor: "fixture-response",
      title: "Respuesta parcial QA",
      filename: "parcial.txt",
      mime: "text/plain",
      bytes: Buffer.from(
        "SEL-1 Sello. Cantidad 2 und. Precio unitario 0 PEN. Entrega 0 días. Vigente 2026-12-01.",
      ),
      context,
      key: randomUUID(),
    });
    const runId = randomUUID(),
      rowId = randomUUID();
    await db.query(
      "INSERT INTO intake_runs(id,source_id,attempt,status) VALUES($1,$2,1,'succeeded')",
      [runId, quoted.id],
    );
    await db.query(
      "UPDATE intake_sources SET status='succeeded',current_run=$2 WHERE id=$1",
      [quoted.id, runId],
    );
    const fields = {
      reference: "SEL-1",
      description: "Sello",
      quantity: "2",
      unit: "und",
      unitPrice: "0",
      currency: "PEN",
      tax: "incluido",
      leadDays: 0,
      validUntil: "2026-12-01",
      category: "repuesto",
      matchedItemId: state.items[0].id,
      readingReviewed: true,
      technicalReviewed: false,
    };
    await db.query(
      "INSERT INTO intake_rows(id,source_id,run_id,ordinal,kind,fields,raw,flags,evidence) VALUES($1,$2,$3,0,'quote',$4,'{}','[]','{}')",
      [rowId, quoted.id, runId, fields],
    );
    const registration = await app!.inject({
      method: "POST",
      url: `/api/work/intakes/${quoted.id}/response`,
      headers: { cookie: cookies.sales },
      payload: {
        key: randomUUID(),
        revision: (await readState(pool, "work")).revision,
        sourceRevision: 1,
      },
    });
    assert.equal(registration.statusCode, 200, registration.body);
    const before = await readState(pool, "work");
    const applied = await applyIntakeRows(
      pool,
      "work",
      quoted.id,
      {
        key: randomUUID(),
        revision: before.revision,
        sourceRevision: 1,
        purpose: "quote",
        rows: [{ id: rowId, revision: 1 }],
      },
      "fixture-response",
    );
    const after = await readState(pool, "work");
    assert.equal(after.state.messages.length, before.state.messages.length);
    assert.equal(after.state.offers[0].sourceId, registration.json().messageId);
    assert.equal(after.state.offers[0].unitPrice, 0);
    assert.equal(after.state.offers[0].reviewed, false);
    assert.equal(
      (
        await db.query(
          "SELECT count(*)::int n FROM attachments WHERE source_id=$1",
          [registration.json().messageId],
        )
      ).rows[0].n,
      1,
    );
    assert.equal(applied.applied, 1);
  });
  await test("R27/R31 exige contexto confirmado y permite registrar el original si falló la extracción", async () => {
    const failed = await createIntake(pool, {
      space: "work",
      actor: "fixture-response",
      title: "Original con error de lectura QA",
      filename: "respuesta.txt",
      mime: "text/plain",
      bytes: Buffer.from(text),
      context: { ...context, purpose: "auto" },
      key: randomUUID(),
    });
    const url = `/api/work/intakes/${failed.id}/response`;
    const body = () => ({ key: randomUUID(), revision: 0, sourceRevision: 1 });
    let current = await readState(pool, "work");
    await db.query(
      "UPDATE intake_sources SET status='failed',error='Error sintético de lectura' WHERE id=$1",
      [failed.id],
    );
    const unassigned = await app!.inject({
      method: "POST",
      url,
      headers: { cookie: cookies.sales },
      payload: { ...body(), revision: current.revision },
    });
    assert.equal(unassigned.statusCode, 422, unassigned.body);
    const assigned = await updateIntakeContext(
      pool,
      "work",
      failed.id,
      1,
      context,
      "fixture-response",
    );
    assert.equal(assigned.revision, 2);
    const response = await app!.inject({
      method: "POST",
      url,
      headers: { cookie: cookies.sales },
      payload: { ...body(), sourceRevision: 2, revision: current.revision },
    });
    assert.equal(response.statusCode, 200, response.body);
    const after = await readState(pool, "work");
    assert.equal(after.state.offers.length, current.state.offers.length);
    assert.equal(
      after.state.messages.length,
      current.state.messages.length + 1,
    );
    await db.query("UPDATE intake_sources SET status='queued' WHERE id=$1", [
      failed.id,
    ]);
    const pending = await app!.inject({
      method: "POST",
      url,
      headers: { cookie: cookies.sales },
      payload: { ...body(), sourceRevision: 2, revision: after.revision },
    });
    assert.equal(pending.statusCode, 422, pending.body);
  });
} finally {
  if (app) await app.close();
  await db.query("ROLLBACK");
  db.release();
  await actual.end();
}
