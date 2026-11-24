import type { ComponenteEvaluado, Evaluation } from '../types/hpi';
import type { AssessmentState } from '../../../shared/cylinder-viewer';
import { materializeClassification } from './classificationState';
import { classificationSignature, workClassificationInput } from './workClassification';
import { patchEvaluationComponent, syncLegacyComponentsMap } from '../utils/hpiRules';

// Tokens belong to this editor session. Neither their snapshots nor an unchecked
// restore flag are accepted from report JSON, server responses or local storage.
export type SuggestionUndo = Readonly<{ componentId: string; suggestionId: string }>;
type Decision = { id: string; state: AssessmentState };
type Snapshot = {
  expected: string;
  component: Pick<ComponenteEvaluado, 'comentario' | 'recomendacion' | 'appliedAiSuggestions'>;
  components: Decision[];
  points: Decision[];
};
const snapshots = new WeakMap<SuggestionUndo, Snapshot>();
const decision = (value: AssessmentState): AssessmentState =>
  structuredClone({
    workAssessment: value.workAssessment,
    workAssessments: value.workAssessments,
    workAssessmentIndependent: value.workAssessmentIndependent,
    workAssessmentSource: value.workAssessmentSource,
  });
const decisions = (values: (AssessmentState & { id: string })[]) =>
  values.map((value) => ({ id: value.id, state: decision(value) }));
function fingerprint(report: Evaluation, componentId: string) {
  const normalized = materializeClassification(report),
    component = normalized.componentesEvaluados.find((c) => c.id === componentId);
  return JSON.stringify({
    id: report.id,
    source: report.sourceId,
    revision: report.savedRevision,
    status: report.savedEditingStatus,
    run: report.workClassificationRunId,
    input: classificationSignature(workClassificationInput(normalized)),
    components: normalized.componentesEvaluados.map((c) => [c.id, c.tipo]),
    parts: normalized.assemblyView?.parts.map((p) => [p.id, p.componentId, p.family]),
    points: normalized.assemblyView?.points.map((p) => [p.id, p.partId, p.observation]),
    decisions: decisions(normalized.componentesEvaluados),
    pointDecisions: decisions(normalized.assemblyView?.points || []),
    provenance: component?.appliedAiSuggestions,
  });
}
export function prepareSuggestionUndo(
  report: Evaluation,
  componentId: string,
  patch: Partial<ComponenteEvaluado>,
): SuggestionUndo | null {
  const before = materializeClassification(report),
    component = before.componentesEvaluados.find((c) => c.id === componentId);
  const previous = component?.appliedAiSuggestions || [],
    applied = patch.appliedAiSuggestions,
    last = applied?.[applied.length - 1];
  if (
    report.savedEditingStatus === 'finalizado' ||
    !component ||
    !last ||
    !applied ||
    applied.length !== previous.length + 1 ||
    JSON.stringify(applied.slice(0, -1)) !== JSON.stringify(previous) ||
    last.beforeText !== component[last.target] ||
    last.afterText !== patch[last.target] ||
    last.afterText === last.beforeText
  )
    return null;
  const next = { ...before, ...patchEvaluationComponent(before, componentId, patch) };
  const token = Object.freeze({ componentId, suggestionId: last.id });
  snapshots.set(token, {
    expected: fingerprint(next, componentId),
    component: structuredClone({
      comentario: component.comentario,
      recomendacion: component.recomendacion,
      appliedAiSuggestions: component.appliedAiSuggestions,
    }),
    components: decisions(before.componentesEvaluados),
    points: decisions(before.assemblyView?.points || []),
  });
  return token;
}
export function canUndoSuggestion(report: Evaluation, token: SuggestionUndo | null): boolean {
  const snapshot = token && snapshots.get(token);
  return (
    !!snapshot &&
    report.savedEditingStatus !== 'finalizado' &&
    fingerprint(report, token!.componentId) === snapshot.expected
  );
}
export function restoreSuggestion(report: Evaluation, token: SuggestionUndo): Evaluation | null {
  if (!canUndoSuggestion(report, token)) return null;
  const snapshot = snapshots.get(token)!,
    normalized = materializeClassification(report);
  const restore = <T extends AssessmentState & { id: string }>(value: T, list: Decision[]): T => ({
    ...value,
    ...structuredClone(list.find((item) => item.id === value.id)!.state),
  });
  const components = normalized.componentesEvaluados.map((c) => ({
    ...restore(c, snapshot.components),
    ...(c.id === token.componentId ? structuredClone(snapshot.component) : {}),
  }));
  return {
    ...normalized,
    componentesEvaluados: components,
    componentes: syncLegacyComponentsMap(components),
    ...(normalized.assemblyView
      ? {
          assemblyView: {
            ...normalized.assemblyView,
            points: normalized.assemblyView.points.map((p) => restore(p, snapshot.points)),
          },
        }
      : {}),
  };
}
