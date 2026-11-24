export type DecisionProvider = 'local' | 'typesafe' | 'openai';
export type DecisionRun = {
  provider: DecisionProvider;
  execution: string;
  status: string;
  metric: string | null;
  modelRequested: string | null;
  modelResolved: string | null;
  levels: string[];
  error?: string;
  guard: { local: { status: string }; remoteProbability: number | null };
  usage: {
    inputTokens: number | null;
    outputTokens: number | null;
    cachedInputTokens: number | null;
    latencyMs: number;
  };
  clauses: {
    text: string;
    accepted: boolean;
    reason: string;
    levels: string[];
    scores: { level: string; value: number }[];
  }[];
};
export type DecisionEvaluation = {
  id: string;
  reportId: string;
  documentCode: string;
  componentId: string;
  component: string;
  revision: number;
  createdAt: string;
  runs: DecisionRun[];
};
export async function decisionRequest<T>(path: string, token: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch('/api/local/rag/admin/decision-evaluations' + path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: {
        authorization: 'Bearer ' + token,
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(90000),
    });
  } catch {
    throw Error(
      'No se pudo completar la consulta. Revisa el historial antes de repetir una evaluación.',
    );
  }
  const data = await response.json().catch(() => ({ error: 'Respuesta no disponible' }));
  if (!response.ok) throw Error(data.error || 'No se pudo completar la evaluación');
  return data;
}
