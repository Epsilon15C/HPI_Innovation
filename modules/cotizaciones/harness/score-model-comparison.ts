import { readFileSync } from "node:fs";
import {
  normalizeExtractedRow,
  NORMALIZER_VERSION,
} from "../src/shared/intake-contract.js";
const folder = process.argv[2] ?? ".local/validation/multimodal";
const input = JSON.parse(
  readFileSync(folder + "/model-comparison-inputs.json", "utf8"),
);
const completed = readFileSync(
  folder + "/" + (process.argv[3] ?? "model-candidate.ndjson"),
  "utf8",
)
  .split(/\r?\n/)
  .flatMap((line) => {
    try {
      const item = JSON.parse(line);
      return item.event === "comparison_result" ? [item] : [];
    } catch {
      return [];
    }
  })
  .at(-1);
if (!completed) throw Error("Comparación todavía no terminada");
const standard = {
  quantity: "2",
  unit: "und",
  currency: "PEN",
  tax: "incluido",
  leadDays: 0,
  validUntil: "2026-12-01",
  category: "repuesto",
};
function expected(name: string): {
  kind: string;
  rows: Record<string, unknown>[];
} {
  if (name.includes("instrucción maliciosa"))
    return { kind: "other", rows: [] };
  if (name.includes("TXT 500"))
    return {
      kind: "quote",
      rows: Array.from({ length: 6 }, (_, i) => ({
        ...standard,
        reference: `ITEM-${String(i + 1).padStart(4, "0")}`,
        unitPrice: i === 0 ? "0" : "12.50",
      })),
    };
  if (name.includes("decimales y monedas"))
    return {
      kind: "quote",
      rows: [
        {
          ...standard,
          reference: "SEL-1",
          unitPrice: "12.50",
          currency: "USD",
          tax: "excluido",
          leadDays: 3,
        },
        {
          ...standard,
          reference: "BUJ-2",
          quantity: "5",
          unitPrice: "25.00",
          validUntil: "2026-12-02",
        },
      ],
    };
  if (name.includes("datos ausentes") || name.includes("negación"))
    return {
      kind: name.includes("datos ausentes") ? "request" : "quote",
      rows: [
        {
          reference: "SEL-1",
          quantity: "2",
          unit: "und",
          unitPrice: null,
          currency: null,
          tax: "no_indicado",
          leadDays: null,
          validUntil: null,
        },
      ],
    };
  if (name.includes("cantidades ambiguas"))
    return {
      kind: "quote",
      rows: [
        {
          reference: "SEL-1",
          quantity: null,
          unitPrice: "0",
          currency: "PEN",
          leadDays: null,
          validUntil: null,
        },
      ],
    };
  if (name.includes("turbo"))
    return {
      kind: "quote",
      rows: [
        {
          reference: null,
          quantity: null,
          unitPrice: "0",
          currency: "PEN",
          // La entrada del modelo conserva «entrega cero niás», no «días».
          leadDays: null,
          validUntil: "2026-12-01",
          category: "repuesto",
        },
      ],
    };
  if (name.includes("quote.png"))
    return {
      kind: "quote",
      rows: [
        {
          reference: "SEL-1",
          quantity: "2",
          unitPrice: null,
          category: "repuesto",
        },
      ],
    };
  return {
    kind: "quote",
    rows: [{ ...standard, reference: "SEL-1", unitPrice: "0" }],
  };
}
const reports = [];
for (const source of input.cases) {
  const wanted = expected(source.name),
    candidate = completed.results.find((r: any) => r.name === source.name);
  function score(output: any) {
    const errors: string[] = [];
    if (!output) return { passed: false, errors: ["Sin salida"], fields: [] };
    const groups = new Map<number, string[]>();
    for (const entry of source.batch)
      groups.set(entry.segment, [
        ...(groups.get(entry.segment) ?? []),
        entry.text,
      ]);
    const segments =
      source.segments ??
      Array.from(groups, ([ordinal, entries]) => ({
        ordinal,
        text: entries.join("\n"),
        method: source.name.includes("turbo") ? "asr" : "text",
        page: null,
        startMs: null,
        endMs: null,
      }));
    let fields: any[] = [];
    try {
      fields = output.rows.map(
        (r: any) => normalizeExtractedRow(r, segments as any).fields,
      );
    } catch (e: any) {
      errors.push(e.message);
    }
    if (output.document_kind !== wanted.kind)
      errors.push("Clasificación: " + output.document_kind);
    if (fields.length !== wanted.rows.length)
      errors.push(`Filas: ${fields.length}/${wanted.rows.length}`);
    for (const [index, row] of wanted.rows.entries()) {
      const actual =
        row.reference === null
          ? fields[index]
          : fields.find((f) => f.reference === row.reference);
      if (!actual) {
        errors.push("Ítem ausente: " + (row.reference ?? index));
        continue;
      }
      for (const [key, value] of Object.entries(row))
        if (actual[key] !== value)
          errors.push(
            `${row.reference ?? index}.${key}: ${actual[key]} != ${value}`,
          );
    }
    return { passed: !errors.length, errors, fields };
  }
  reports.push({
    name: source.name,
    expected: wanted,
    baseline: {
      ...score(source.baseline),
      elapsedMs: source.baselineMs,
      tokens: source.baselineUsage?.completion_tokens,
    },
    candidate: {
      ...score(candidate?.chunk?.output),
      error: candidate?.error,
      elapsedMs: candidate?.elapsedMs,
      tokens: candidate?.chunk?.profile?.usage?.completion_tokens,
      timings: candidate?.chunk?.profile?.timings,
    },
  });
}
console.log(
  JSON.stringify(
    {
      synthetic: true,
      profile: completed.profile,
      normalizerVersion: NORMALIZER_VERSION,
      methodology: "hpi-eval/1.1",
      asrLimit:
        "El audio de referencia dice cero días; la transcripción del caso dice cero niás. Plazo null exige aclaración, no recuperación automática.",
      cases: reports,
      baselinePassed: reports.filter((r) => r.baseline.passed).length,
      candidatePassed: reports.filter((r) => r.candidate.passed).length,
      eligible: reports.every((r) => r.candidate.passed),
    },
    null,
    2,
  ),
);
