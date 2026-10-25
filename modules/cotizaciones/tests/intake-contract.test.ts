import { test } from "node:test";
import assert from "node:assert/strict";
import {
  normalizeDecimal,
  normalizeUnit,
  normalizeExtractedRow,
  blockers,
  rawRowSchema,
  modelOutputSchema,
  reviewedFieldsSchema,
  intakeContextSchema,
  type RawIntakeRow,
} from "../src/shared/intake-contract.js";
test("R21/R27 canal declarado se conserva y no se inventa para fuentes antiguas", () => {
  const base = { purpose: "auto", otId: null, requestId: null, language: "es" };
  assert.equal(
    intakeContextSchema.parse({ ...base, originChannel: "whatsapp" })
      .originChannel,
    "whatsapp",
  );
  assert.equal(intakeContextSchema.parse(base).originChannel, "manual");
  assert.throws(() =>
    intakeContextSchema.parse({ ...base, originChannel: "autoconectado" }),
  );
});
test("R26 cantidad/precio literal conserva cero, coma decimal y ausentes", () => {
  assert.equal(normalizeDecimal(null).value, null);
  assert.equal(normalizeDecimal("0,00").value, "0.00");
  assert.equal(normalizeDecimal("S/ 1.250,50").value, "1250.50");
  assert.equal(normalizeDecimal("USD 1,250.50").value, "1250.50");
  assert.equal(normalizeDecimal("2,5").value, "2.5");
  assert.equal(normalizeDecimal("cero").value, "0");
  assert.equal(normalizeDecimal("dos").value, "2");
});
test("R26 números ambiguos o científicos no se inventan", () => {
  for (const v of ["1.234", "1,234", "1e3", "ciento veinte", "-1", "10,000,00"])
    assert.equal(normalizeDecimal(v).value, null, v);
});
test("R26 unidad normalizada conserva una unidad técnica no reconocida", () => {
  assert.equal(normalizeUnit("unidades"), "und");
  assert.equal(normalizeUnit("und."), "und");
  assert.equal(normalizeUnit("juego."), "juego.");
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
} satisfies RawIntakeRow;
test("R26 confianza baja de ASR permanece visible aunque el modelo declare confianza alta", () => {
  const result = normalizeExtractedRow(raw as any, [
    {
      ordinal: 0,
      text: raw.quote,
      page: null,
      startMs: 0,
      endMs: 1000,
      method: "asr",
      confidence: 0.5,
    },
  ]);
  assert.ok(result.flags.includes("asr_low_confidence"));
  assert.equal(result.evidence.sourceConfidence, 0.5);
});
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
test("R26 un número de fecha no constituye cantidad y cero soles es literal", () => {
  const quote =
    "Sello de pistón. Cantinazos uninales. Precio unitario cero soles. Vigente hasta el 1 de diciembre de 2026.";
  const result = normalizeExtractedRow(
    {
      ...raw,
      reference: null,
      quantity_raw: "1",
      unit_raw: "uninales",
      unit_price_raw: "cero soles",
      quote,
    },
    [
      {
        ordinal: 0,
        text: quote,
        method: "asr",
        page: null,
        startMs: 0,
        endMs: 16000,
      },
    ],
  );
  assert.equal(result.fields.quantity, null);
  assert.ok(result.flags.includes("quantity_context_ambiguous"));
  assert.equal(result.fields.unitPrice, "0");
  for (const text of [
    "Cantidad 1 und. Vigente hasta el 1 de diciembre.",
    "1 unidad a 0 PEN.",
    '{"referencia":"A-1","cantidad":"1","unidad":"und","precio_unitario":"0"}',
  ]) {
    const valid = normalizeExtractedRow(
      {
        ...raw,
        reference: null,
        quantity_raw: "1",
        unit_raw: "und",
        quote: text,
      },
      [
        {
          ordinal: 0,
          text,
          method: "text",
          page: null,
          startMs: null,
          endMs: null,
        },
      ],
    );
    assert.equal(valid.fields.quantity, "1");
  }
});
test("R26 palabras numéricas con moneda explícita no cambian a un número inferido", () => {
  assert.equal(normalizeDecimal("cero soles").value, "0");
  assert.equal(normalizeDecimal("siete soles").value, "7");
  assert.equal(normalizeDecimal("ciento veinte soles").value, null);
});
test("R25/R26 requerimiento o cotización conserva al menos un ítem; otro permite cero", () => {
  for (const kind of ["request", "quote"])
    assert.equal(
      modelOutputSchema.safeParse({
        document_kind: kind,
        rows: [],
        warnings: [],
      }).success,
      false,
    );
  assert.equal(
    modelOutputSchema.safeParse({
      document_kind: "other",
      rows: [],
      warnings: [],
    }).success,
    true,
  );
  assert.equal(
    modelOutputSchema.safeParse({
      document_kind: "other",
      rows: [raw],
      warnings: [],
    }).success,
    false,
    "Otro no puede fabricar una fila para contenido sin ítems",
  );
});
test("R26 cantidad con unidad conocida conserva número y bruto sin convertir unidades", () => {
  for (const [quantity_raw, unit_raw, expected] of [
    ["2 und", "unidades", "2"],
    ["dos unidades", "und", "2"],
    ["2,500 und", "und", null],
    ["2 mm", "m", null],
    ["1 diciembre", "diciembre", null],
  ]) {
    const quote = `A-1 Sello. ${quantity_raw}. Precio unitario 0 PEN.`;
    const result = normalizeExtractedRow(
      { ...raw, quantity_raw, unit_raw, quote } as any,
      [
        {
          ordinal: 0,
          text: quote,
          method: "text",
          page: null,
          startMs: null,
          endMs: null,
        },
      ],
    );
    assert.equal(result.fields.quantity, expected, quantity_raw!);
    assert.equal(result.raw.quantity_raw, quantity_raw);
    assert.equal(result.fields.readingReviewed, false);
  }
});
