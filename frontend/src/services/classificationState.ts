import type { Evaluation } from '../types/hpi';
import {
  defaultAssembly,
  type AssessmentState,
  type WorkAssessmentSource,
} from '../../../shared/cylinder-viewer';
import {
  classificationSignature,
  workClassificationInput,
  type ClassificationRun,
} from './workClassification';

export function materializeClassification(report: Evaluation): Evaluation {
  const runId = report.workClassificationRunId;
  if (!runId) return report;
  const source: WorkAssessmentSource = { type: 'classification', runId, status: 'current' };
  const assign = <T extends AssessmentState>(target: T): T =>
    target.workAssessmentSource
      ? target
      : { ...target, workAssessmentSource: source, workAssessmentIndependent: true };
  return {
    ...report,
    workClassificationRunId: undefined,
    componentesEvaluados: report.componentesEvaluados.map(assign),
    ...(report.assemblyView
      ? { assemblyView: { ...report.assemblyView, points: report.assemblyView.points.map(assign) } }
      : {}),
  };
}
const componentText = (report: Evaluation, id: string) => {
  const c = report.componentesEvaluados.find((c) => c.id === id);
  return c ? [c.id, c.comentario, c.recomendacion] : null;
};
const pointText = (report: Evaluation, id: string) => {
  const p = report.assemblyView?.points.find((p) => p.id === id),
    part = report.assemblyView?.parts.find((part) => part.id === p?.partId);
  return p
    ? [p.id, p.observation, part?.componentId || '', componentText(report, part?.componentId || '')]
    : null;
};
export function reconcileAssessmentEdit(previous: Evaluation, next: Evaluation): Evaluation {
  const before = materializeClassification(previous),
    after = materializeClassification(next);
  const revise = <T extends AssessmentState>(old: T | undefined, value: T, changed: boolean): T => {
    if (
      !value.workAssessmentSource &&
      old?.workAssessmentSource &&
      JSON.stringify([value.workAssessment, value.workAssessments]) ===
        JSON.stringify([old.workAssessment, old.workAssessments])
    )
      value = {
        ...value,
        workAssessmentSource: old.workAssessmentSource,
        workAssessmentIndependent: old.workAssessmentIndependent,
      };
    const source = value.workAssessmentSource;
    return changed &&
      source?.type === 'classification' &&
      old?.workAssessmentSource?.type === 'classification' &&
      source.runId === old.workAssessmentSource.runId
      ? {
          ...value,
          workAssessment: undefined,
          workAssessments: undefined,
          workAssessmentIndependent: true,
          workAssessmentSource: { ...source, status: 'stale' },
        }
      : value;
  };
  return {
    ...after,
    componentesEvaluados: after.componentesEvaluados.map((c) =>
      revise(
        before.componentesEvaluados.find((old) => old.id === c.id),
        c,
        JSON.stringify(componentText(before, c.id)) !== JSON.stringify(componentText(after, c.id)),
      ),
    ),
    ...(after.assemblyView
      ? {
          assemblyView: {
            ...after.assemblyView,
            points: after.assemblyView.points.map((p) =>
              revise(
                before.assemblyView?.points.find((old) => old.id === p.id),
                p,
                JSON.stringify(pointText(before, p.id)) !== JSON.stringify(pointText(after, p.id)),
              ),
            ),
          },
        }
      : {}),
  };
}
export function classificationTarget(
  report: Evaluation,
  kind: 'component' | 'point',
  id: string,
): AssessmentState | undefined {
  const normalized = materializeClassification(report);
  return kind === 'component'
    ? normalized.componentesEvaluados.find((c) => c.id === id)
    : normalized.assemblyView?.points.find((p) => p.id === id);
}
export function manualDecisionSignature(
  report: Evaluation,
  kind: 'component' | 'point',
  id: string,
) {
  const target = classificationTarget(report, kind, id);
  return JSON.stringify([
    target?.workAssessment,
    target?.workAssessments,
    target?.workAssessmentSource,
    target?.workAssessmentIndependent,
  ]);
}
export function applyClassificationRun(
  report: Evaluation,
  run: ClassificationRun,
  replace?: { kind: 'component' | 'point'; id: string },
  guard?: { inputSignature: string; manualDecision?: string },
): Partial<Evaluation> {
  if (
    report.savedEditingStatus === 'finalizado' ||
    (guard &&
      (classificationSignature(workClassificationInput(report)) !== guard.inputSignature ||
        (replace &&
          manualDecisionSignature(report, replace.kind, replace.id) !== guard.manualDecision)))
  )
    return {};
  const normalized = materializeClassification(report),
    state = normalized.assemblyView || defaultAssembly(normalized.componentesEvaluados);
  const assign = <T extends AssessmentState & { id: string }>(
    kind: 'component' | 'point',
    target: T,
  ): T => {
    const manual =
      target.workAssessmentSource?.type === 'manual' ||
      (!target.workAssessmentSource && !!target.workAssessment);
    if (manual && !(replace?.kind === kind && replace.id === target.id))
      return {
        ...target,
        workAssessmentSource: { type: 'manual' },
        workAssessmentIndependent: target.workAssessmentIndependent ?? true,
      };
    const result = run.results.find((r) => r.kind === kind && r.id === target.id);
    if (!result) return target;
    return {
      ...target,
      workAssessment: result.levels.includes('work') ? 'work' : result.levels[0],
      workAssessments: result.levels.length > 1 ? result.levels : undefined,
      workAssessmentIndependent: true,
      workAssessmentSource: { type: 'classification', runId: run.id, status: 'current' },
    };
  };
  return {
    workClassificationRunId: undefined,
    componentesEvaluados: normalized.componentesEvaluados.map((c) => assign('component', c)),
    assemblyView: { ...state, points: state.points.map((p) => assign('point', p)) },
  };
}
export function clearCopiedAssessment<T extends AssessmentState>(
  target: T,
  legacyRunId?: string,
): T {
  if (target.workAssessmentSource?.type !== 'classification' && !legacyRunId) return target;
  return {
    ...target,
    workAssessment: undefined,
    workAssessments: undefined,
    workAssessmentSource: undefined,
    workAssessmentIndependent: true,
  };
}
export function copyWithoutClassification(report: Evaluation): Evaluation {
  return {
    ...report,
    appliedReportSuggestions: undefined,
    workClassificationRunId: undefined,
    componentesEvaluados: report.componentesEvaluados.map((c) => ({
      ...clearCopiedAssessment(c, report.workClassificationRunId),
      appliedAiSuggestions: c.appliedAiSuggestions?.filter((item) => !item.citation?.proposalId),
    })),
    ...(report.assemblyView
      ? {
          assemblyView: {
            ...report.assemblyView,
            points: report.assemblyView.points.map((p) =>
              clearCopiedAssessment(p, report.workClassificationRunId),
            ),
          },
        }
      : {}),
  };
}
