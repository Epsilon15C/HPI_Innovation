import { assessTextSafety } from '../backend/src/local/text-safety';

type Input = {
  id: string;
  componentesEvaluados: { id: string; tipo: string; posicion?: string; recomendacion: string }[];
  trabajos: string[];
  conclusiones: string[];
};
export type ConsolidationTarget = 'trabajos' | 'conclusiones';
export type ConsolidationChoice = { key: string; target: ConsolidationTarget };
export type ConsolidationPlan = {
  reportId: string;
  signature: string;
  rows: { key: string; text: string; sources: string[]; available: ConsolidationTarget[] }[];
  blocked: { name: string }[];
};
export type ConsolidationUndo = {
  reportId: string;
  before: Pick<Input, 'trabajos' | 'conclusiones'>;
  after: Pick<Input, 'trabajos' | 'conclusiones'>;
};
const targets: ConsolidationTarget[] = ['trabajos', 'conclusiones'];
const normalize = (text: string) =>
  text.normalize('NFC').trim().replace(/\s+/gu, ' ').toLocaleLowerCase('es');
const contains = (rows: string[], text: string) =>
  rows.some((row) => normalize(row) === normalize(text));
const signature = (value: Input) =>
  JSON.stringify({
    id: value.id,
    sources: value.componentesEvaluados.map((c) => [c.id, c.tipo, c.posicion, c.recomendacion]),
    trabajos: value.trabajos,
    conclusiones: value.conclusiones,
  });
export const reportConsolidationSignature = signature;
const lists = (value: Pick<Input, 'trabajos' | 'conclusiones'>) => ({
  trabajos: [...value.trabajos],
  conclusiones: [...value.conclusiones],
});
const sameLists = (
  a: Pick<Input, 'trabajos' | 'conclusiones'>,
  b: Pick<Input, 'trabajos' | 'conclusiones'>,
) => targets.every((target) => JSON.stringify(a[target]) === JSON.stringify(b[target]));

/** Literal preparation only. The source is never interpreted as an instruction or a diagnosis. */
export function prepareReportConsolidation(value: Input): ConsolidationPlan {
  if (
    value.componentesEvaluados.length > 100 ||
    value.componentesEvaluados.some((c) => c.recomendacion.length > 12000) ||
    value.componentesEvaluados.reduce((n, c) => n + c.recomendacion.length, 0) > 48000
  )
    throw Error(
      'Hay demasiado texto para prepararlo completo. Revisa las recomendaciones por pieza.',
    );
  if (
    new Set(value.componentesEvaluados.map((c) => c.id)).size !== value.componentesEvaluados.length
  )
    throw Error('Hay piezas con la misma identidad. Revisa los componentes.');
  const result: ConsolidationPlan = {
      reportId: value.id,
      signature: signature(value),
      rows: [],
      blocked: [],
    },
    grouped = new Map<string, ConsolidationPlan['rows'][number]>();
  for (const component of value.componentesEvaluados) {
    const text = component.recomendacion;
    if (!text.trim()) continue;
    const name = [component.tipo, component.posicion]
      .filter(
        (part, index, all) =>
          !!part &&
          all.findIndex((other) => other && normalize(other) === normalize(part!)) === index,
      )
      .join(' · ');
    if (assessTextSafety(text).status === 'review') {
      result.blocked.push({ name });
      continue;
    }
    const normalized = normalize(text),
      existing = grouped.get(normalized);
    if (existing) {
      if (!existing.sources.includes(name)) existing.sources.push(name);
      continue;
    }
    const row = {
      key: component.id,
      text,
      sources: [name],
      available: targets.filter((target) => !contains(value[target], text)),
    };
    grouped.set(normalized, row);
    result.rows.push(row);
  }
  return result;
}

export function applyReportConsolidation(
  value: Input,
  plan: ConsolidationPlan,
  choices: ConsolidationChoice[],
) {
  if (value.id !== plan.reportId || signature(value) !== plan.signature)
    throw Error('Las recomendaciones o los textos cambiaron. Vuelve a preparar la selección.');
  const actual = prepareReportConsolidation(value),
    before = lists(value),
    after = lists(value),
    added = { trabajos: 0, conclusiones: 0 };
  for (const choice of choices) {
    const row = actual.rows.find((r) => r.key === choice.key);
    if (!row || !targets.includes(choice.target))
      throw Error('La selección ya no está disponible. Vuelve a prepararla.');
    if (!contains(after[choice.target], row.text)) {
      after[choice.target].push(row.text);
      added[choice.target]++;
    }
  }
  return added.trabajos + added.conclusiones
    ? {
        patch: after,
        added,
        undo: { reportId: value.id, before, after: lists(after) } as ConsolidationUndo,
      }
    : { patch: {}, added, undo: null };
}

export const canUndoReportConsolidation = (value: Input, undo: ConsolidationUndo) =>
  value.id === undo.reportId && sameLists(value, undo.after);
export function undoReportConsolidation(value: Input, undo: ConsolidationUndo) {
  if (!canUndoReportConsolidation(value, undo))
    throw Error('Hay ediciones posteriores. Se conservan tus textos.');
  return lists(undo.before);
}

/** Former entry point cannot auto-infer work, replace manual lists or approve recommendations. */
export function consolidarInformeDesdeRecomendaciones<T extends Input & { repuestos: unknown[] }>(
  value: T,
) {
  return { ...lists(value), repuestos: [...value.repuestos] };
}
