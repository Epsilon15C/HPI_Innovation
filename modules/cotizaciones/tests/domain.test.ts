import { test } from "node:test";
import assert from "node:assert/strict";
import {
  cell,
  coverage,
  applyCommand,
  emptyState,
  remindersDue,
  validateExtraction,
} from "../src/shared/domain.js";
const now = "2026-10-24T12:00:00Z";
test("R27/R30 añadir faltantes conserva solicitud y rechaza lote inválido", () => {
  let s = withOffer();
  s = applyCommand(
    s,
    {
      type: "item",
      otId: s.ots[0].id,
      code: "B",
      description: "Buje",
      quantity: 3,
      unit: "und",
    },
    now,
  );
  const request = s.requests[0],
    original = structuredClone(s);
  for (const itemIds of [
    [s.items[0].id],
    ["ajeno"],
    [s.items[1].id, s.items[1].id],
    [],
  ]) {
    assert.throws(() =>
      applyCommand(
        s,
        { type: "requestItemsAdded", id: request.id, itemIds },
        now,
      ),
    );
    assert.deepEqual(s, original);
  }
  const next = applyCommand(
    s,
    { type: "requestItemsAdded", id: request.id, itemIds: [s.items[1].id] },
    now,
  );
  assert.deepEqual(next.requests[0], {
    ...request,
    itemIds: s.items.map((i) => i.id),
  });
  assert.deepEqual(next.offers, s.offers);
  assert.deepEqual(next.messages, s.messages);
  assert.throws(() =>
    applyCommand(
      s,
      { type: "requestItemsAdded", id: "missing", itemIds: [s.items[1].id] },
      now,
    ),
  );
});
const base = () => {
  let s = emptyState();
  for (const c of [
    {
      type: "ot",
      code: "OT-TEST",
      client: "Cliente",
      owner: "Ventas",
      neededAt: "2026-11-01",
    },
    {
      type: "supplier",
      name: "Proveedor",
      contact: "Contacto",
      channel: "whatsapp",
    },
  ])
    s = applyCommand(s, c as any, now);
  s = applyCommand(
    s,
    {
      type: "item",
      otId: s.ots[0].id,
      code: "A",
      description: "Sello",
      quantity: 2,
      unit: "und",
    },
    now,
  );
  return applyCommand(
    s,
    {
      type: "request",
      otId: s.ots[0].id,
      supplierId: s.suppliers[0].id,
      itemIds: [s.items[0].id],
      dueAt: "2026-10-23T12:00:00Z",
    },
    now,
  );
};
function withOffer(patch: any = {}) {
  let s = base();
  s = applyCommand(
    s,
    {
      type: "message",
      requestId: s.requests[0].id,
      channel: "whatsapp",
      text: "A: 2 unidades a 0 PEN, entrega 3 días",
      receivedAt: now,
    },
    now,
  );
  return applyCommand(
    s,
    {
      type: "offer",
      requestId: s.requests[0].id,
      itemId: s.items[0].id,
      sourceId: s.messages[0].id,
      quantity: 2,
      unitPrice: 0,
      currency: "PEN",
      leadDays: 3,
      validUntil: "2026-11-01",
      tax: "excluido",
      reviewed: true,
      ...patch,
    },
    now,
  );
}
test("R05 respuesta recibida no equivale a oferta", () => {
  const s = base();
  assert.equal(cell(s, s.items[0].id, s.suppliers[0].id, now).tone, "red");
});
test("R04/R05 precio cero es válido y cobertura completa", () => {
  const s = withOffer();
  assert.equal(cell(s, s.items[0].id, s.suppliers[0].id, now).tone, "green");
  assert.equal(coverage(s, s.ots[0].id, now).covered, 1);
});
test("R05 parcial y revisión pendiente no cierran ítem", () => {
  for (const p of [{ quantity: 1 }, { reviewed: false }]) {
    const s = withOffer(p);
    assert.equal(cell(s, s.items[0].id, s.suppliers[0].id, now).tone, "amber");
    assert.equal(coverage(s, s.ots[0].id, now).covered, 0);
  }
});
test("R05 oferta vencida no cubre", () => {
  const s = withOffer({ validUntil: "2026-10-23" });
  assert.equal(coverage(s, s.ots[0].id, now).covered, 0);
});
test("R05 vigencia termina al cerrar el día en Lima", () => {
  const s = withOffer({ validUntil: "2026-10-24" });
  assert.equal(coverage(s, s.ots[0].id, "2026-10-25T03:00:00Z").covered, 1);
  assert.equal(coverage(s, s.ots[0].id, "2026-10-25T05:00:01Z").covered, 0);
});
test("R06 vencimiento compara instantes con zona horaria", () => {
  let s = base();
  s = applyCommand(
    s,
    {
      type: "reminder",
      requestId: s.requests[0].id,
      owner: "Ventas",
      dueAt: "2026-10-24T09:00:00-05:00",
      note: "Zona Lima",
    },
    now,
  );
  assert.equal(remindersDue(s, "2026-10-24T12:00:00Z").length, 0);
  assert.equal(remindersDue(s, "2026-10-24T15:00:00Z").length, 1);
});
test("R05 alternativas parciales no se suman", () => {
  let s = withOffer({ quantity: 1 });
  s = applyCommand(
    s,
    { type: "offer", ...s.offers[0], quantity: 1 } as any,
    now,
  );
  assert.equal(coverage(s, s.ots[0].id, now).covered, 0);
});
test("R01 rechaza cantidad inválida y OT duplicada", () => {
  const s = base();
  assert.throws(() =>
    applyCommand(
      s,
      {
        type: "item",
        otId: s.ots[0].id,
        code: "B",
        description: "Prueba",
        quantity: 0,
        unit: "und",
      },
      now,
    ),
  );
  assert.throws(() =>
    applyCommand(
      s,
      {
        type: "ot",
        code: "ot-test",
        client: "X",
        owner: "X",
        neededAt: "2026-11-01",
      },
      now,
    ),
  );
});
test("R04 rechaza fuente e ítem ajenos", () => {
  const s = withOffer();
  for (const patch of [{ sourceId: "otra" }, { itemId: "otro" }])
    assert.throws(() =>
      applyCommand(s, { ...s.offers[0], type: "offer", ...patch } as any, now),
    );
});
test("R06 recordatorio vencido visible una vez; completar lo retira", () => {
  let s = base();
  s = applyCommand(
    s,
    {
      type: "reminder",
      requestId: s.requests[0].id,
      owner: "Ventas",
      dueAt: "2026-10-23T10:00:00Z",
      note: "Consultar faltantes",
    },
    now,
  );
  assert.equal(remindersDue(s, now).length, 1);
  s = applyCommand(s, { type: "reminderDone", id: s.reminders[0].id }, now);
  assert.equal(remindersDue(s, now).length, 0);
});
test("R08 extracción rechaza cita inexistente e ítem ajeno", () => {
  const s = withOffer();
  const source = s.messages[0];
  const p = {
    sourceId: source.id,
    lines: [
      {
        itemId: s.items[0].id,
        quantity: 2,
        unitPrice: 0,
        currency: "PEN",
        quote: "2 unidades",
        confidence: 0.9,
      },
    ],
  };
  assert.equal(validateExtraction(s, p).lines.length, 1);
  assert.throws(() =>
    validateExtraction(s, {
      ...p,
      lines: [{ ...p.lines[0], quote: "Inventado" }],
    }),
  );
  assert.throws(() =>
    validateExtraction(s, {
      ...p,
      lines: [{ ...p.lines[0], itemId: "ajeno" }],
    }),
  );
});
