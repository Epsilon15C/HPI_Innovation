import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { Pool } from "pg";
import { readState, execute } from "../src/server/db.js";
import {
  createIntake,
  listIntakeRows,
  reviewIntakeRows,
  applyIntakeRows,
} from "../src/server/intake.js";
import { coverage, cell } from "../src/shared/domain.js";
const url = process.env.TEST_DATABASE_URL;
if (!url || new URL(url).pathname != "/hpi_quotes_test")
  throw Error("Sólo hpi_quotes_test");
const pool = new Pool({ connectionString: url, max: 2 }),
  space = "work",
  actor = "fixture-scale-500";
const phase = process.argv[2];
const code = "OT-ESCALA-500";
const read = () => readState(pool, space);
async function command(input: unknown) {
  const { revision } = await read();
  return execute(pool, space, actor, randomUUID(), revision, input);
}
async function source(title: string) {
  const row = (
    await pool.query(
      "select * from intake_sources where title=$1 order by created_at desc limit 1",
      [title],
    )
  ).rows[0];
  assert.ok(row, "Fuente no creada");
  assert.equal(
    row.status,
    "succeeded",
    `${title}: ${row.status} ${row.error ?? ""}`,
  );
  return row;
}
async function applyAll(title: string, purpose: "request" | "quote") {
  const src = await source(title);
  let count = 0;
  const started = performance.now();
  for (;;) {
    const batch = await listIntakeRows(pool, space, src.id, {
      status: "proposed",
      limit: 100,
    });
    if (!batch.rows.length) break;
    for (const row of batch.rows) {
      assert.equal(row.evidence.method, "table");
      assert.equal(row.fields.quantity, "2");
      assert.equal(row.fields.unit, "und");
      assert.ok(row.evidence.quote.includes(row.fields.reference));
      assert.equal(row.fields.technicalReviewed, false);
      if (purpose === "quote") assert.ok(row.fields.matchedItemId);
    }
    const reviewed = await reviewIntakeRows(
      pool,
      space,
      src.id,
      {
        sourceRevision: src.revision,
        readingReviewed: true,
        rows: batch.rows.map((r) => ({ id: r.id, revision: r.revision })),
      },
      actor,
    );
    const { revision } = await read(),
      input = {
        key: randomUUID(),
        revision,
        sourceRevision: src.revision,
        purpose,
        rows: reviewed.rows.map((r) => ({ id: r.id, revision: r.revision })),
      };
    const applied = await applyIntakeRows(pool, space, src.id, input, actor),
      replay = await applyIntakeRows(pool, space, src.id, input, actor);
    assert.deepEqual(replay, applied);
    count += applied.applied;
  }
  assert.equal(count, 500);
  return { count, elapsedMs: Math.round(performance.now() - started) };
}
try {
  if (phase === "seed") {
    let { state } = await read();
    assert.ok(
      !state.ots.some((o) => o.code === code),
      "Ya existe el caso; no duplica",
    );
    await command({
      type: "ot",
      code,
      client: "Cliente ficticio · prueba de 500",
      owner: "Ventas de pruebas",
      neededAt: "2026-12-01",
    });
    ({ state } = await read());
    const ot = state.ots.find((o) => o.code === code)!;
    const src = await createIntake(pool, {
      space,
      actor,
      title: "ESCALA 500 · requerimiento",
      filename: "requerimiento-500.csv",
      mime: "text/csv",
      bytes: readFileSync("/evidence/fixtures/quote-500.csv"),
      context: {
        purpose: "request",
        otId: ot.id,
        requestId: null,
        language: "es",
      },
      key: randomUUID(),
    });
    console.log(JSON.stringify({ phase, id: src.id, ot: ot.id }));
  } else if (phase === "requirements") {
    const requirements = await applyAll(
      "ESCALA 500 · requerimiento",
      "request",
    );
    await command({
      type: "supplier",
      name: "Proveedor escala ficticio",
      contact: "Sin contacto externo",
      channel: "email",
    });
    const { state } = await read(),
      ot = state.ots.find((o) => o.code === code)!,
      supplier = state.suppliers.find(
        (p) => p.name === "Proveedor escala ficticio",
      )!,
      items = state.items.filter((i) => i.otId === ot.id);
    assert.equal(items.length, 500);
    await command({
      type: "request",
      otId: ot.id,
      supplierId: supplier.id,
      itemIds: items.map((i) => i.id),
      dueAt: "2026-12-01T15:00:00Z",
    });
    const r = (await read()).state.requests.find((r) => r.otId === ot.id)!;
    const src = await createIntake(pool, {
      space,
      actor,
      title: "ESCALA 500 · cotización",
      filename: "cotizacion-500.xlsx",
      mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      bytes: readFileSync("/evidence/fixtures/quote-500.xlsx"),
      context: {
        purpose: "quote",
        otId: ot.id,
        requestId: r.id,
        language: "es",
      },
      key: randomUUID(),
    });
    console.log(
      JSON.stringify({ phase, requirements, quoteId: src.id, requestId: r.id }),
    );
  } else if (phase === "quotes") {
    const applied = await applyAll("ESCALA 500 · cotización", "quote");
    let { state } = await read();
    const ot = state.ots.find((o) => o.code === code)!,
      r = state.requests.find((r) => r.otId === ot.id)!;
    const offers = state.offers.filter((o) => o.requestId === r.id);
    assert.equal(offers.length, 500);
    assert.equal(new Set(offers.map((o) => o.itemId)).size, 500);
    assert.ok(offers.every((o) => o.reviewed === false));
    assert.ok(offers.some((o) => o.unitPrice === 0));
    assert.equal(new Set(offers.map((o) => o.sourceId)).size, 1);
    assert.equal(coverage(state, ot.id).covered, 0);
    assert.ok(
      offers.every((o) => cell(state, o.itemId, r.supplierId).tone === "amber"),
    );
    await command({
      type: "item",
      otId: ot.id,
      code: "FALTANTE-501",
      description: "Buje adicional sintético",
      quantity: 3,
      unit: "und",
    });
    ({ state } = await read());
    await command({
      type: "requestItemsAdded",
      id: r.id,
      itemIds: [state.items.at(-1)!.id],
    });
    ({ state } = await read());
    assert.equal(
      state.requests.find((q) => q.id === r.id)!.itemIds.length,
      501,
    );
    assert.deepEqual(
      state.offers.filter((o) => o.requestId === r.id),
      offers,
    );
    await command({
      type: "reminder",
      requestId: r.id,
      owner: "Ventas de pruebas",
      dueAt: "2026-10-24T15:00:00Z",
      note: "Revisar equivalencias de 500 ofertas y pedir precio del faltante 501",
    });
    const attachment = (
      await pool.query("select sha256 from attachments where source_id=$1", [
        offers[0].sourceId,
      ])
    ).rows;
    assert.equal(attachment.length, 1);
    console.log(
      JSON.stringify({
        phase,
        applied,
        offers: 500,
        requestItems: 501,
        sourceMessages: 1,
        attachments: 1,
        technicalReviewPending: 500,
        coverage: 0,
        zeroPreserved: true,
        synthetic: true,
      }),
    );
  } else throw Error("Fase: seed | requirements | quotes");
} finally {
  await pool.end();
}
