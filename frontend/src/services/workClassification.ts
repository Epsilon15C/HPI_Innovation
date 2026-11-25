import type { Evaluation } from '../types/hpi';
import type { WorkAssessment } from '../../../shared/cylinder-viewer';
export function workClassificationInput(report: Evaluation) {
  return {
    reportId: report.id,
    components: report.componentesEvaluados.map((c) => ({
      id: c.id,
      observation: c.comentario,
      recommendation: c.recomendacion,
    })),
    points: (report.assemblyView?.points || [])
      .map((p) => ({
        id: p.id,
        componentId:
          report.assemblyView?.parts.find((part) => part.id === p.partId)?.componentId || '',
        observation: p.observation,
      }))
      .filter((p) => report.componentesEvaluados.some((c) => c.id === p.componentId)),
  };
}
export type ClassificationInput = ReturnType<typeof workClassificationInput>;
export function classificationSignature(input: ClassificationInput) {
  return JSON.stringify([
    input.reportId,
    input.components.map((c) => [c.id, c.observation, c.recommendation]),
    input.points.map((p) => [p.id, p.componentId, p.observation]),
  ]);
}
export function targetClassificationSignature(
  input: ClassificationInput,
  kind: 'component' | 'point',
  id: string,
) {
  const point = kind === 'point' ? input.points.find((p) => p.id === id) : undefined;
  return JSON.stringify([
    input.reportId,
    kind,
    kind === 'component'
      ? input.components.find((c) => c.id === id)
      : { point, component: input.components.find((c) => c.id === point?.componentId) },
  ]);
}
type Reference = {
  text: string;
  source: { filename?: string; page?: number; sha256?: string } | null;
  reviewStatus: string;
};
type Candidate = {
  exampleId: string;
  level: WorkAssessment;
  score: number;
  reference?: Reference | null;
};
export type ClassificationResult = {
  kind: 'component' | 'point';
  id: string;
  levels: WorkAssessment[];
  primary?: WorkAssessment;
  status: 'pending' | 'classified';
  pendingReason?: 'empty' | 'input_limit' | 'unsafe_text' | 'unresolved_clauses';
  diagnostics?: {
    text: string;
    accepted: boolean;
    reason: 'accepted' | 'low_score' | 'low_margin';
    best: Candidate;
    alternative: Candidate;
    margin: number;
  }[];
};
export type ClassificationRun = {
  id: string;
  results: ClassificationResult[];
  configVersion: string;
  engine: string;
  reused: boolean;
};
export type ClassificationAudit = ClassificationRun & {
  input: ClassificationInput;
  thresholds: { minScore: number; minMargin: number };
};
async function answer(response: Response) {
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || 'No se pudo consultar la propuesta');
  return body;
}
export async function classifyWorkText(report: Evaluation): Promise<ClassificationRun> {
  return answer(
    await fetch('/api/local/work-classification/runs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(workClassificationInput(report)),
      signal: AbortSignal.timeout(120000),
    }),
  );
}
export async function getClassificationAudit(
  id: string,
  signal: AbortSignal,
): Promise<ClassificationAudit> {
  return answer(
    await fetch('/api/local/work-classification/runs/' + encodeURIComponent(id), {
      signal,
      cache: 'no-store',
    }),
  );
}
