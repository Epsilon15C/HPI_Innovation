import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyState, applyCommand, type State } from "../src/shared/domain.js";
import {
  attentionItems,
  sortItems,
  matrixCsv,
  offerConditions,
} from "../src/shared/operations.js";
const now = "2026-10-25T15:00:00.000Z";
function fixture() {
  let s = emptyState();
  const add = (c: unknown) => (s = applyCommand(s, c, now));
  add({
    type: "ot",
    code: "OT-UX",
    client: "Ejemplo",
    owner: "Ventas",
    neededAt: "2026-11-01",
  });
  add({
    type: "supplier",
    name: "Proveedor",
    contact: "Contacto",
    channel: "email",
  });
  for (const code of ["Z", "A", "B"])
    add({
      type: "item",
      otId: s.ots[0].id,
      code,
      description: code === "Z" ? "=SUM(1,2)" : `Ítem ${code}`,
      quantity: 4,
      unit: "und",
    });
  add({
    type: "request",
    otId: s.ots[0].id,
    supplierId: s.suppliers[0].id,
    itemIds: s.items.slice(0, 2).map((i) => i.id),
    dueAt: "2026-10-24T15:00:00Z",
  });
  return {
    get s() {
      return s;
    },
    add,
  };
}
function complete(f: ReturnType<typeof fixture>) {
  f.add({
    type: "message",
    requestId: f.s.requests[0].id,
    channel: "email",
    text: "Oferta",
    receivedAt: now,
  });
  for (const i of f.s.items.slice(0, 2))
    f.add({
      type: "offer",
      requestId: f.s.requests[0].id,
      sourceId: f.s.messages[0].id,
      itemId: i.id,
      quantity: 4,
      unitPrice: 0,
      currency: "PEN",
      leadDays: 0,
      validUntil: "2026-11-01",
      tax: "incluido",
      reviewed: true,
    });
}
test("R35 prioriza vencidos, no duplica solicitud y excluye otra OT", () => {
  const f = fixture();
  f.add({
    type: "reminder",
    requestId: f.s.requests[0].id,
    owner: "Ana",
    dueAt: "2026-10-25T13:00:00Z",
    note: "Confirmar respuesta",
  });
  const tasks = attentionItems(f.s, f.s.ots[0].id, now);
  assert.equal(tasks[0].kind, "reminder");
  assert.equal(tasks[0].owner, "Ana");
  assert.equal(tasks.filter((t) => t.kind === "no-response").length, 0);
  assert.equal(tasks.filter((t) => t.kind === "unassigned").length, 1);
  assert.deepEqual(attentionItems(f.s, "otra-ot", now), []);
});
test("R35 sin respuesta vencida tiene una alerta; futuro sólo sugiere programar", () => {
  const f = fixture();
  assert.equal(
    attentionItems(f.s, undefined, now).filter(
      (t) => t.requestId === f.s.requests[0].id,
    ).length,
    1,
  );
  assert.equal(attentionItems(f.s, undefined, now)[0].kind, "no-response");
  f.s.requests[0].dueAt = "2026-10-26T15:00:00Z";
  assert.equal(
    attentionItems(f.s, undefined, now).find(
      (t) => t.requestId === f.s.requests[0].id,
    )?.kind,
    "unscheduled",
  );
});
test("R35 proveedor completo no pide seguimiento; recordatorio abierto conserva su acción", () => {
  const f = fixture();
  complete(f);
  assert.equal(
    attentionItems(f.s, undefined, now).some(
      (t) => t.requestId === f.s.requests[0].id,
    ),
    false,
  );
  f.add({
    type: "reminder",
    requestId: f.s.requests[0].id,
    owner: "Ana",
    dueAt: "2026-10-25T13:00:00Z",
    note: "Cerrar revisión",
  });
  assert.equal(attentionItems(f.s, undefined, now)[0].kind, "reminder");
  f.add({ type: "reminderDone", id: f.s.reminders[0].id });
  assert.equal(
    attentionItems(f.s, undefined, now).some((t) => t.kind === "reminder"),
    false,
  );
});

test("R35 un recordatorio futuro no oculta un plazo de respuesta ya vencido", () => {
  const f = fixture();
  f.add({
    type: "reminder",
    requestId: f.s.requests[0].id,
    owner: "Ana",
    dueAt: "2026-10-26T15:00:00Z",
    note: "Seguimiento previsto",
  });
  assert.equal(
    attentionItems(f.s, undefined, now).find(
      (t) => t.requestId === f.s.requests[0].id,
    )?.kind,
    "no-response",
  );
});
test("R36 ordena por prioridad sin mutar ni perder identidades", () => {
  const f = fixture();
  complete(f);
  const before = f.s.items.map((i) => i.id);
  const sorted = sortItems(f.s, f.s.items, "priority", now);
  assert.equal(sorted[0].code, "B");
  assert.deepEqual(
    sortItems(f.s, f.s.items, "reference", now).map((i) => i.code),
    ["A", "B", "Z"],
  );
  assert.deepEqual(
    f.s.items.map((i) => i.id),
    before,
  );
  assert.deepEqual(new Set(sorted.map((i) => i.id)), new Set(before));
});
test("R37 CSV respeta selección, precio cero, vacío y protección de fórmulas", () => {
  const f = fixture();
  complete(f);
  const csv = matrixCsv(
    f.s,
    f.s.ots[0].id,
    f.s.items.slice(0, 1),
    f.s.suppliers,
    now,
  );
  assert.ok(csv.startsWith("\uFEFF"));
  assert.ok(csv.includes("'=SUM(1,2)"));
  assert.equal(csv.split("\r\n").length, 2);
  assert.match(csv, /"0";"PEN"/);
  const missing = matrixCsv(
    f.s,
    f.s.ots[0].id,
    f.s.items.slice(2),
    f.s.suppliers,
    now,
  );
  assert.ok(missing.includes('"";"";"";"";"";""'));
  assert.equal(
    matrixCsv(f.s, f.s.ots[0].id, [], f.s.suppliers, now).split("\r\n").length,
    1,
  );
  f.s.items[0].description = '=HYPERLINK("https://example.invalid","Ver")';
  assert.ok(
    matrixCsv(
      f.s,
      f.s.ots[0].id,
      f.s.items.slice(0, 1),
      f.s.suppliers,
      now,
    ).includes('\'=HYPERLINK(""https://example.invalid"",""Ver"")'),
  );
});
test("R38 enumera todas las condiciones sin ocultar parcial ni impuestos", () => {
  const f = fixture();
  complete(f);
  const o = f.s.offers[0];
  o.quantity = 1;
  o.reviewed = false;
  o.tax = "no_indicado";
  o.validUntil = "2026-10-24";
  const conditions = offerConditions(
    f.s,
    f.s.items[0].id,
    f.s.suppliers[0].id,
    now,
  );
  assert.ok(conditions.some((v) => v.includes("3 und")));
  assert.ok(conditions.some((v) => v.includes("técnica")));
  assert.ok(conditions.some((v) => v.includes("Impuestos")));
  assert.ok(conditions.some((v) => v.includes("vencida")));
});
