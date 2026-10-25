import { test } from "node:test";
import assert from "node:assert/strict";
import {
  normalizeDecimal,
  normalizeUnit,
  normalizeExtractedRow,
  blockers,
  rawRowSchema,
  reviewedFieldsSchema,
} from "../src/shared/intake-contract.js";
test("R26 cantidad/precio literal conserva cero, coma decimal y ausentes", () => {
  assert.equal(normalizeDecimal(null).value, null);
  assert.equal(normalizeDecimal("0,00").value, "0.00");
  assert.equal(normalizeDecimal("S/ 1.250,50").value, "1250.50");
  assert.equal(normalizeDecimal("USD 1,250.50").value, "1250.50");
  assert.equal(normalizeDecimal("2,5").value, "2.5");
});
test("R26 números ambiguos o científicos no se inventan", () => {
  for (const v of ["1.234", "1,234", "1e3", "ciento veinte", "-1", "10,000,00"])
    assert.equal(normalizeDecimal(v).value, null, v);
});
test("R26 unidad normalizada conserva una unidad técnica no reconocida", () => {
  assert.equal(normalizeUnit("unidades"), "und");
  assert.equal(normalizeUnit("kit"), "kit");
  assert.equal(normalizeUnit("juego"), "juego");
  assert.equal(normalizeUnit(null), null);
});
const raw = {
  reference: "A-1",
  description: "Sello",
  quantity_raw: "2",
  unit_raw: "unidades",
  unit_price_raw: "0",
  currency: "PEN",
  tax: "incluido",
  lead_days: 0,
  valid_until: "2026-11-01",
  category: "repuesto",
  segment: 0,
  quote: "A-1: 2 unidades a 0 PEN",
  confidence: 0.95,
};
test("R26 evidencia literal obligatoria y revisión inicial siempre pendiente", () => {
  const n = normalizeExtractedRow(raw as any, [
    {
      ordinal: 0,
      text: raw.quote,
      page: 2,
      startMs: null,
      endMs: null,
      method: "ocr",
    },
  ]);
  assert.equal(n.fields.unitPrice, "0");
  assert.equal(n.fields.readingReviewed, false);
  assert.equal(n.fields.technicalReviewed, false);
  assert.equal(n.evidence.page, 2);
  assert.ok(n.flags.includes("ocr_reading"));
  assert.throws(() =>
    normalizeExtractedRow({ ...raw, quote: "Inventado" } as any, [
      {
        ordinal: 0,
        text: raw.quote,
        page: 2,
        startMs: null,
        endMs: null,
        method: "ocr",
      },
    ]),
  );
});
test("R30 bloquea fila no revisada, identidad ajena y ausentes; cero no es ausente", () => {
  const n = normalizeExtractedRow(raw as any, [
    {
      ordinal: 0,
      text: raw.quote,
      page: 1,
      startMs: null,
      endMs: null,
      method: "native",
    },
  ]);
  assert.ok(blockers(n.fields, "quote", []).length);
  const f = {
    ...n.fields,
    readingReviewed: true,
    matchedItemId: "e9ff9bb5-b5b9-4130-8037-9e156df538f1",
  };
  assert.equal(blockers(f, "quote", [f.matchedItemId]).length, 0);
  assert.ok(
    blockers({ ...f, unitPrice: null }, "quote", [f.matchedItemId]).includes(
      "Precio unitario pendiente",
    ),
  );
  assert.ok(blockers(f, "quote", []).length);
});
test("R26 contrato estricto rechaza campos de órdenes y tipos no esperados", () => {
  assert.equal(
    rawRowSchema.safeParse({ ...raw, execute: "comprar" }).success,
    false,
  );
  assert.equal(reviewedFieldsSchema.safeParse({ quantity: 0 }).success, false);
});
