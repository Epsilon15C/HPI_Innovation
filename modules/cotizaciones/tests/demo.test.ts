import { test } from "node:test";
import assert from "node:assert/strict";
import { demoState } from "../src/shared/demo.js";
import { cell, coverage } from "../src/shared/domain.js";
const now = "2026-10-25T15:00:00.000Z";
test("R19 ejemplo con cuatro ítems, tres canales, parcial explícito y cobertura 50%", () => {
  const s = demoState(now),
    ot = s.ots[0],
    items = s.items.filter((i) => i.otId === ot.id);
  assert.equal(items.length, 4);
  assert.equal(s.requests.filter((r) => r.otId === ot.id).length, 3);
  assert.equal(new Set(s.suppliers.map((p) => p.channel)).size, 3);
  assert.equal(coverage(s, ot.id, now).percent, 50);
  const buje = items.find((i) => i.code === "BUJ-045")!;
  assert.match(cell(s, buje.id, s.suppliers[1].id, now).label, /Parcial/);
  assert.ok(s.reminders.some((r) => r.done));
  assert.ok(s.reminders.some((r) => !r.done && r.dueAt < now));
  assert.ok(s.reminders.some((r) => !r.done && r.dueAt > now));
});
test("R19 todas las cantidades y precios de ofertas figuran en su mensaje de origen", () => {
  const s = demoState(now);
  for (const o of s.offers) {
    const i = s.items.find((i) => i.id === o.itemId)!,
      m = s.messages.find((m) => m.id === o.sourceId)!;
    assert.ok(
      m.text.includes(
        `${i.code}: ${o.quantity} ${i.unit} a ${o.unitPrice} ${o.currency}`,
      ),
      `${i.code}: fuente inconsistente`,
    );
    assert.ok(m.text.includes(o.validUntil));
  }
});
