import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyState, applyCommand, type State } from "../src/shared/domain.js";
import {
  requestSummary,
  itemSummary,
  filterItems,
  deadlineLabel,
  channelLabel,
  workspaceRevision,
  tableOriginLabel,
} from "../src/shared/presentation.js";
const now = "2026-10-25T15:00:00.000Z";
test("R29 historial no abre snapshot de OT a partir de una revisión de fila o fuente", () => {
  assert.equal(workspaceRevision("intakeRowReviewed", { revision: 2 }), null);
  assert.equal(
    workspaceRevision("intakeContextChanged", { revision: 2 }),
    null,
  );
  assert.equal(workspaceRevision("intakeApplied", { revision: 2 }), 2);
  assert.equal(
    workspaceRevision("intakeResponseRegistered", { revision: 3 }),
    3,
  );
  assert.equal(workspaceRevision("offer", { revision: 0 }), 0);
  assert.equal(workspaceRevision("offer", { revision: "2" }), null);
});
function fixture() {
  let s = emptyState();
  const add = (c: unknown) => (s = applyCommand(s, c, now));
  add({
    type: "ot",
    code: "OT-UI",
    client: "Ficticio",
    owner: "Ventas",
    neededAt: "2026-11-01",
  });
  add({
    type: "supplier",
    name: "Proveedor ficticio",
    contact: "Contacto",
    channel: "whatsapp",
  });
  for (const [code, description] of [
    ["A", "Sello"],
    ["B", "Buje"],
  ])
    add({
      type: "item",
      otId: s.ots[0].id,
      code,
      description,
      quantity: 4,
      unit: "und",
    });
  add({
    type: "request",
    otId: s.ots[0].id,
    supplierId: s.suppliers[0].id,
    itemIds: s.items.map((i) => i.id),
    dueAt: now,
  });
  return s;
}
function message(s: State) {
  return applyCommand(
    s,
    {
      type: "message",
      requestId: s.requests[0].id,
      channel: "whatsapp",
      text: "A: 2 und a 50 PEN; B: 4 und a 80 PEN",
      receivedAt: now,
    },
    now,
  );
}
function offer(s: State, itemId: string, quantity = 4, reviewed = true) {
  return applyCommand(
    s,
    {
      type: "offer",
      requestId: s.requests[0].id,
      sourceId: s.messages[0].id,
      itemId,
      quantity,
      unitPrice: 50,
      currency: "PEN",
      leadDays: 3,
      validUntil: "2026-11-01",
      tax: "incluido",
      reviewed,
    },
    now,
  );
}
test("R14 mensaje recibido no produce estado verde de proveedor", () => {
  let s = fixture();
  assert.equal(requestSummary(s, s.requests[0].id, now).label, "Sin respuesta");
  s = message(s);
  const p = requestSummary(s, s.requests[0].id, now);
  assert.equal(p.label, "Respuesta sin oferta");
  assert.notEqual(p.tone, "green");
  assert.equal(p.covered, 0);
});
test("R14 respuesta parcial muestra cobertura y próxima acción", () => {
  let s = message(fixture());
  s = offer(s, s.items[0].id, 2);
  const p = requestSummary(s, s.requests[0].id, now);
  assert.equal(p.label, "Respuesta parcial");
  assert.equal(p.partial, 1);
  assert.equal(p.missing, 1);
  assert.match(p.nextAction, /cantidad|faltan|pendiente/i);
});
test("R14 sólo todas las líneas completas cierran el proveedor", () => {
  let s = message(fixture());
  s = offer(s, s.items[0].id);
  s = offer(s, s.items[1].id, 4, false);
  assert.notEqual(requestSummary(s, s.requests[0].id, now).tone, "green");
  s = offer(s, s.items[1].id);
  assert.equal(requestSummary(s, s.requests[0].id, now).tone, "green");
});
test("R15 filtros conservan identidad y distinguen revisión de sin oferta", () => {
  let s = message(fixture());
  s = offer(s, s.items[0].id, 2);
  assert.equal(itemSummary(s, s.items[0].id, now).tone, "amber");
  assert.deepEqual(
    filterItems(s, s.ots[0].id, "sello", "review", "", now).map((i) => i.code),
    ["A"],
  );
  assert.deepEqual(
    filterItems(s, s.ots[0].id, "", "missing", "", now).map((i) => i.code),
    ["B"],
  );
  assert.equal(filterItems(s, s.ots[0].id, "", "covered", "", now).length, 0);
});
test("R15 sólo cotizado si alguna alternativa completa, no sumar parciales", () => {
  let s = message(fixture());
  s = offer(s, s.items[0].id, 2);
  s = offer(s, s.items[0].id, 2);
  assert.equal(itemSummary(s, s.items[0].id, now).tone, "amber");
  assert.equal(requestSummary(s, s.requests[0].id, now).covered, 0);
});
test("R16 vencido, futuro y completado se entienden sin color", () => {
  assert.match(
    deadlineLabel("2026-10-25T12:00:00Z", false, now).label,
    /Vencido/,
  );
  assert.equal(
    deadlineLabel("2026-10-25T12:00:00Z", true, now).label,
    "Completado",
  );
  assert.match(
    deadlineLabel("2026-10-26T15:00:00Z", false, now).label,
    /En 1 día/,
  );
});
test("R17 etiquetas legibles de los canales", () => {
  assert.equal(channelLabel("whatsapp"), "WhatsApp");
  assert.equal(channelLabel("email"), "Correo");
  assert.equal(channelLabel("telefono"), "Teléfono");
});
test("R26/R29 la revisión identifica hoja/fila sólo con procedencia versionada válida", () => {
  assert.equal(
    tableOriginLabel({
      positionVersion: "sheet-row/1.0",
      sheet: "Repuestos",
      sourceRow: 4,
    }),
    "Hoja «Repuestos» · fila 4",
  );
  for (const metadata of [
    null,
    {},
    { sheet: "Repuestos", sourceRow: 4 },
    { positionVersion: "sheet-row/1.0", sheet: "", sourceRow: 2 },
    { positionVersion: "sheet-row/1.0", sheet: "Repuestos", sourceRow: 0 },
    { positionVersion: "sheet-row/1.0", sheet: "Repuestos", sourceRow: "4" },
  ])
    assert.equal(tableOriginLabel(metadata), null);
});
test("R16 no exagerar el vencimiento al pasar de una hora o día", () => {
  assert.equal(
    deadlineLabel("2026-10-24T14:59:00Z", false, now).label,
    "Vencido hace 1 día",
  );
  assert.equal(
    deadlineLabel("2026-10-25T11:59:00Z", false, now).label,
    "Vencido hace 3 h",
  );
});
