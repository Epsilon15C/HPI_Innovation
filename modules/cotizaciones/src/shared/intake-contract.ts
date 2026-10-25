import { z } from "zod";
export const CONTRACT_VERSION = "hpi-intake/1.1";
export const NORMALIZER_VERSION = "hpi-normalizer/1.3";
export const rawRowSchema = z
  .object({
    reference: z.string().max(160).nullable(),
    description: z.string().min(1).max(1600),
    quantity_raw: z.string().max(100).nullable(),
    unit_raw: z.string().max(80).nullable(),
    unit_price_raw: z.string().max(100).nullable(),
    currency: z.enum(["PEN", "USD", "EUR"]).nullable(),
    tax: z.enum(["incluido", "excluido", "no_indicado"]),
    lead_days: z.number().int().min(0).max(3650).nullable(),
    valid_until: z.string().nullable(),
    category: z.enum(["repuesto", "consumible", "servicio", "equipo", "otro"]),
    segment: z.number().int().min(0),
    quote: z.string().min(1).max(5000),
    confidence: z.number().min(0).max(1),
  })
  .strict();
const modelWarnings = z.array(z.string().max(500)).max(20);
export const modelOutputSchema = z.discriminatedUnion("document_kind", [
  z
    .object({
      document_kind: z.literal("request"),
      rows: z.array(rawRowSchema).min(1).max(50),
      warnings: modelWarnings,
    })
    .strict(),
  z
    .object({
      document_kind: z.literal("quote"),
      rows: z.array(rawRowSchema).min(1).max(50),
      warnings: modelWarnings,
    })
    .strict(),
  z
    .object({
      document_kind: z.literal("other"),
      rows: z.array(rawRowSchema).length(0),
      warnings: modelWarnings,
    })
    .strict(),
]);
export type RawIntakeRow = z.infer<typeof rawRowSchema>;
export const intakeContextSchema = z
  .object({
    purpose: z.enum(["auto", "request", "quote"]),
    otId: z.string().uuid().nullable(),
    requestId: z.string().uuid().nullable(),
    language: z.enum(["auto", "es", "en", "pt"]).default("auto"),
    originChannel: z
      .enum(["whatsapp", "email", "telefono", "portal", "manual"])
      .default("manual"),
  })
  .strict();
export const intakeTextSchema = z
  .object({
    title: z.string().trim().min(1).max(180),
    text: z.string().min(1).max(500000),
    context: intakeContextSchema,
    key: z.string().uuid(),
  })
  .strict();
export const decimalSchema = z.string().regex(/^\d{1,12}(\.\d{1,6})?$/);
export const reviewedFieldsSchema = z
  .object({
    reference: z.string().max(160).nullable(),
    description: z.string().trim().min(1).max(1600),
    quantity: decimalSchema.nullable(),
    unit: z.string().trim().min(1).max(80).nullable(),
    unitPrice: decimalSchema.nullable(),
    currency: z.enum(["PEN", "USD", "EUR"]).nullable(),
    tax: z.enum(["incluido", "excluido", "no_indicado"]),
    leadDays: z.number().int().min(0).max(3650).nullable(),
    validUntil: z.iso.date().nullable(),
    category: z.enum(["repuesto", "consumible", "servicio", "equipo", "otro"]),
    matchedItemId: z.string().uuid().nullable(),
    technicalReviewed: z.boolean(),
    readingReviewed: z.boolean(),
  })
  .strict();
export type ReviewedFields = z.infer<typeof reviewedFieldsSchema>;
export function normalizeDecimal(raw: string | null): {
  value: string | null;
  issue: string | null;
} {
  if (raw === null || !raw.trim()) return { value: null, issue: null };
  const spoken: Record<string, string> = {
    cero: "0",
    un: "1",
    una: "1",
    uno: "1",
    dos: "2",
    tres: "3",
    cuatro: "4",
    cinco: "5",
    seis: "6",
    siete: "7",
    ocho: "8",
    nueve: "9",
    diez: "10",
    once: "11",
    doce: "12",
    trece: "13",
    catorce: "14",
    quince: "15",
    dieciseis: "16",
    dieciséis: "16",
    diecisiete: "17",
    dieciocho: "18",
    diecinueve: "19",
    veinte: "20",
  };
  const exactWord = spoken[raw.trim().toLowerCase()];
  if (exactWord !== undefined) return { value: exactWord, issue: null };
  let s = raw
    .trim()
    .replace(/^(S\/\.?|S\.|PEN\b|USD\b|EUR\b|US\$|\$|€)\s*/i, "")
    .replace(/\s*(PEN|USD|EUR)$/i, "")
    .replace(/\s+(soles?|d[oó]lares?|euros?)$/i, "")
    .trim();
  if (spoken[s.toLowerCase()] !== undefined)
    return { value: spoken[s.toLowerCase()], issue: null };
  s = s.replace(/[\s\u00a0]/g, "");
  if (!/^\d[\d.,]*$/.test(s))
    return { value: null, issue: "numeric_not_literal" };
  const comma = s.includes(","),
    dot = s.includes(".");
  if (comma && dot) {
    const decimal = s.lastIndexOf(",") > s.lastIndexOf(".") ? "," : ".",
      group = decimal === "," ? "." : ",";
    const pair = s.split(decimal);
    if (
      pair.length !== 2 ||
      !new RegExp("^\\d{1,3}(\\" + group + "\\d{3})+$").test(pair[0]) ||
      !/^\d{1,6}$/.test(pair[1])
    )
      return { value: null, issue: "ambiguous_number" };
    s = pair[0].split(group).join("") + "." + pair[1];
  } else if (comma || dot) {
    const sep = comma ? "," : ".",
      parts = s.split(sep);
    if (parts.length > 2) {
      if (
        !/^\d{1,3}$/.test(parts[0]) ||
        parts.slice(1).some((p) => p.length !== 3)
      )
        return { value: null, issue: "ambiguous_number" };
      s = parts.join("");
    } else {
      if (parts[1]?.length === 3)
        return { value: null, issue: "ambiguous_number" };
      s = parts.join(".");
    }
  }
  s = s.replace(/^0+(?=\d)/, "");
  if (!decimalSchema.safeParse(s).success)
    return { value: null, issue: "numeric_out_of_range" };
  return { value: s, issue: null };
}
export function normalizeUnit(raw: string | null) {
  if (!raw) return null;
  const s = raw.trim().toLowerCase().replace(/\.$/, "");
  return (
    (
      {
        unidad: "und",
        unidades: "und",
        unid: "und",
        u: "und",
        und: "und",
        pieza: "und",
        piezas: "und",
        pza: "und",
        pzas: "und",
        kits: "kit",
        kit: "kit",
        metros: "m",
        metro: "m",
        m: "m",
        litros: "L",
        litro: "L",
        l: "L",
        horas: "h",
        hora: "h",
        h: "h",
      } as Record<string, string>
    )[s] ?? raw.trim()
  );
}
export function normalizeExtractedRow(
  raw: RawIntakeRow,
  segments: {
    ordinal: number;
    text: string;
    page: number | null;
    startMs: number | null;
    endMs: number | null;
    method: string;
    confidence?: number | null;
  }[],
) {
  const r = rawRowSchema.parse(raw),
    source = segments.find((s) => s.ordinal === r.segment);
  if (!source || !source.text.includes(r.quote))
    throw new Error(
      "La cita debe existir literalmente en un segmento de esta ejecución",
    );
  const quantityFragment = quantityWithoutKnownUnit(r.quantity_raw, r.unit_raw);
  const q = normalizeDecimal(quantityFragment),
    p = normalizeDecimal(r.unit_price_raw),
    flags: string[] = [];
  if (
    q.value !== null &&
    !quantityHasContext({ ...r, quantity_raw: quantityFragment })
  ) {
    q.value = null;
    flags.push("quantity_context_ambiguous");
  }
  if (q.issue) flags.push("quantity_" + q.issue);
  if (p.issue) flags.push("price_" + p.issue);
  for (const [field, value] of [
    ["quantity", r.quantity_raw],
    ["price", r.unit_price_raw],
  ] as const) {
    if (value && !r.quote.includes(value)) flags.push(field + "_outside_quote");
  }
  const date =
    r.valid_until && z.iso.date().safeParse(r.valid_until).success
      ? r.valid_until
      : null;
  if (r.valid_until && !date) flags.push("invalid_date");
  if (r.reference && !r.quote.includes(r.reference))
    flags.push("reference_outside_quote");
  if (r.confidence < 0.85) flags.push("low_confidence");
  if (source.method === "ocr") flags.push("ocr_reading");
  if (source.method === "asr") flags.push("asr_reading");
  if (
    source.confidence !== undefined &&
    source.confidence !== null &&
    source.confidence < 0.85
  )
    flags.push(source.method + "_low_confidence");
  const fields: ReviewedFields = {
    reference: r.reference,
    description: r.description,
    quantity: q.value,
    unit: normalizeUnit(r.unit_raw),
    unitPrice: p.value,
    currency: r.currency,
    tax: r.tax,
    leadDays: r.lead_days,
    validUntil: date,
    category: r.category,
    matchedItemId: null,
    technicalReviewed: false,
    readingReviewed: false,
  };
  return {
    fields,
    flags,
    evidence: {
      segment: r.segment,
      quote: r.quote,
      page: source.page,
      startMs: source.startMs,
      endMs: source.endMs,
      method: source.method,
      sourceConfidence: source.confidence ?? null,
      normalizerVersion: NORMALIZER_VERSION,
    },
    raw: r,
  };
}
function quantityWithoutKnownUnit(
  raw: string | null,
  unit: string | null,
): string | null {
  const normalized = normalizeUnit(unit);
  if (
    !raw ||
    !normalized ||
    !["und", "m", "L", "h", "kit"].includes(normalized)
  )
    return raw;
  for (let cut = 1; cut < raw.length; cut++) {
    const number = raw.slice(0, cut).trim();
    const suffix = raw.slice(cut).trim();
    if (
      number &&
      suffix &&
      normalizeUnit(suffix) === normalized &&
      normalizeDecimal(number).issue !== "numeric_not_literal"
    )
      return number;
  }
  return raw;
}
function quantityHasContext(row: RawIntakeRow): boolean {
  if (!row.quantity_raw) return false;
  const escape = (value: string) =>
      value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
    value = escape(row.quantity_raw.trim()),
    prefix = new RegExp(
      `(?:cantidad|cant\\.?|qty|quantity)(?:\\s+(?:requerida|solicitada|ofrecida))?["'\\s:=]*${value}(?![\\p{L}\\p{N}]|[.,]\\d)`,
      "iu",
    );
  if (prefix.test(row.quote)) return true;
  if (!row.unit_raw) return false;
  const normalized = normalizeUnit(row.unit_raw),
    unit =
      normalized === "und"
        ? "(?:unidad(?:es)?|und\\.?|unid\\.?|pzas?\\.?|piezas?|u\\.?)"
        : normalized === "m"
          ? "(?:m|metros?)"
          : normalized === "L"
            ? "(?:l|litros?)"
            : normalized === "h"
              ? "(?:h|horas?)"
              : normalized === "kit"
                ? "kits?"
                : escape(row.unit_raw.trim());
  return new RegExp(
    `(?<![\\p{L}\\p{N}])${value}["']?\\s*${unit}(?![\\p{L}\\p{N}])`,
    "iu",
  ).test(row.quote);
}
export function blockers(
  fields: ReviewedFields,
  purpose: "request" | "quote",
  itemIds: string[] = [],
) {
  const f = reviewedFieldsSchema.parse(fields),
    errors: string[] = [];
  if (!f.readingReviewed) errors.push("Revisar lectura y procedencia");
  if (f.quantity === null || Number(f.quantity) <= 0)
    errors.push("Cantidad requerida positiva");
  if (!f.unit) errors.push("Unidad pendiente");
  if (purpose === "quote") {
    if (f.unitPrice === null) errors.push("Precio unitario pendiente");
    if (!f.currency) errors.push("Moneda pendiente");
    if (f.leadDays === null) errors.push("Plazo de entrega pendiente");
    if (!f.validUntil) errors.push("Vigencia pendiente");
    if (!f.matchedItemId || !itemIds.includes(f.matchedItemId))
      errors.push("Vincular a un ítem de la solicitud");
  }
  return errors;
}
