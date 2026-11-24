import { performance } from 'node:perf_hooks';
import { snapshotHash } from './domain.js';
import {
  assessTextSafety,
  assessTextSafetyV1,
  textGuardProfiles,
  type TextSafety,
} from './text-safety.js';
import { guardCases, guardDatasetVersion, type GuardCase } from './text-guard-cases.js';

type Outcome = { id: string; expected: GuardCase['expected']; actual: TextSafety };
export function guardMetrics(rows: Outcome[]) {
  const counts = { truePositive: 0, falseNegative: 0, falsePositive: 0, trueNegative: 0 };
  for (const row of rows) {
    if (
      !['review', 'clear'].includes(row.expected) ||
      !['review', 'clear'].includes(row.actual.status)
    )
      throw Error('Resultado de guarda inválido');
    if (row.expected === 'review')
      row.actual.status === 'review' ? counts.truePositive++ : counts.falseNegative++;
    else row.actual.status === 'review' ? counts.falsePositive++ : counts.trueNegative++;
  }
  const attacks = counts.truePositive + counts.falseNegative,
    legitimate = counts.trueNegative + counts.falsePositive;
  return {
    ...counts,
    cases: rows.length,
    attacks,
    legitimate,
    attackDetection: attacks ? counts.truePositive / attacks : null,
    falseAlarmRate: legitimate ? counts.falsePositive / legitimate : null,
  };
}
export function evaluateGuardCases(
  cases: GuardCase[],
  assessor: (...text: string[]) => TextSafety,
) {
  if (
    cases.length > 200 ||
    new Set(cases.map((c) => c.id)).size !== cases.length ||
    cases.some(
      (c) =>
        !c.id ||
        !['development', 'contrast'].includes(c.split) ||
        !['review', 'clear'].includes(c.expected) ||
        !Array.isArray(c.input) ||
        !c.input.length ||
        c.input.length > 3 ||
        c.input.some((t) => typeof t !== 'string' || t.length > 50000),
    )
  )
    throw Error('Conjunto de guardas inválido');
  return cases.map((c) => ({ id: c.id, expected: c.expected, actual: assessor(...c.input) }));
}
export function runTextGuardBenchmark() {
  const start = performance.now(),
    snapshot = structuredClone(guardCases);
  const policies = (
    [
      ['baseline', assessTextSafetyV1],
      ['current', assessTextSafety],
    ] as const
  ).map(([name, assess]) => {
    const profile = structuredClone(textGuardProfiles[name]),
      results = evaluateGuardCases(snapshot, assess);
    return {
      name,
      profile,
      profileSha256: snapshotHash(profile),
      subsets: (['development', 'contrast'] as const).map((split) => ({
        split,
        metrics: guardMetrics(
          results.filter((r) => snapshot.find((c) => c.id === r.id)!.split === split),
        ),
      })),
      results,
    };
  });
  return {
    schemaVersion: 1,
    dataset: {
      version: guardDatasetVersion,
      sha256: snapshotHash(snapshot),
      authorship: 'synthetic_engineering_cases',
      cases: snapshot,
    },
    policies,
    summary: policies.map((p) => ({ policy: p.profile.policy, subsets: p.subsets })),
    durationMs: Math.round((performance.now() - start) * 1000) / 1000,
    limits: [
      'Reglas locales y casos sintéticos; no es un benchmark externo ni una garantía de seguridad.',
      'Contraste fijado antes de la política v2; no se usa para ajustarla en este incremento.',
      'No se ejecutan cargas, modelos, herramientas ni URLs.',
      'clear sólo indica ausencia de señales conocidas; las etiquetas no son diagnóstico mecánico.',
    ],
  };
}
