import type {
  ReportOverview,
  OverviewReason,
  AssessmentOverview,
  AssessmentQuery,
} from '../../../backend/src/local/report-overview';
export async function fetchReportOverview(
  input: { query?: string; reason?: OverviewReason | ''; page?: number; signal: AbortSignal },
  fetcher: typeof fetch = globalThis.fetch,
): Promise<ReportOverview> {
  const params = new URLSearchParams();
  if (input.query?.trim()) params.set('q', input.query.trim());
  if (input.reason) params.set('reason', input.reason);
  params.set('page', String(input.page || 1));
  const result = await readOverview(
    '/api/local/overview?' + params,
    input.signal,
    fetcher,
    'resumen',
  );
  const keys = [
    'reports',
    'drafts',
    'finalized',
    'components',
    'photos',
    'points',
    'pendingComponents',
    'withoutComponents',
  ];
  if (
    !result.counts ||
    !keys.every((key) => Number.isSafeInteger(result.counts[key]) && result.counts[key] >= 0) ||
    !Array.isArray(result.recent) ||
    !Array.isArray(result.pending) ||
    !Number.isSafeInteger(result.pendingPage) ||
    result.pendingPage < 1 ||
    !Number.isSafeInteger(result.pendingPages) ||
    result.pendingPages < result.pendingPage
  )
    throw unavailable('resumen');
  return result;
}
const unavailable = (context: string) =>
  new Error('No se pudo consultar el ' + context + '. Inténtalo de nuevo.');
async function readOverview(
  url: string,
  signal: AbortSignal,
  fetcher: typeof fetch,
  context: 'resumen' | 'semáforo',
) {
  let response: Response;
  try {
    response = await fetcher(url, { signal, cache: 'no-store' });
  } catch (error) {
    if ((error as Error).name === 'TimeoutError')
      throw Error('La consulta tardó demasiado. Inténtalo de nuevo.');
    throw unavailable(context);
  }
  if (response.status === 401)
    throw Object.assign(new Error('La sesión venció. Vuelve a ingresar.'), { status: 401 });
  if (response.status === 400) throw Error('Revisa la búsqueda y el filtro antes de reintentar.');
  if (!response.ok) throw unavailable(context);
  let result: any;
  try {
    result = await response.json();
  } catch {
    throw unavailable(context);
  }
  if (!result || !Number.isFinite(Date.parse(result.asOf))) throw unavailable(context);
  return result;
}
export async function fetchAssessmentOverview(
  input: AssessmentQuery & { signal: AbortSignal },
  fetcher: typeof fetch = globalThis.fetch,
): Promise<AssessmentOverview> {
  const params = new URLSearchParams();
  if (input.query?.trim()) params.set('q', input.query.trim());
  params.set('page', String(input.page || 1));
  params.set('kind', input.kind || 'component');
  if (input.origin) params.set('origin', input.origin);
  if (input.state) params.set('state', input.state);
  if (input.bucket) params.set('bucket', input.bucket);
  const result = await readOverview(
      '/api/local/overview/assessments?' + params,
      input.signal,
      fetcher,
      'semáforo',
    ),
    s = result.summary,
    integer = (v: unknown) => Number.isSafeInteger(v) && Number(v) >= 0;
  const totalsValid =
    result.totals && ['components', 'points'].every((k) => integer(result.totals[k]));
  const countsValid =
    s &&
    ['total', 'current', 'stale', 'unclassified'].every((k) => integer(s[k])) &&
    s.current + s.stale + s.unclassified === s.total;
  const levelsValid =
    s?.levels &&
    ['good', 'minor', 'work', 'mixed'].every((k) => integer(s.levels[k])) &&
    Object.values(s.levels).reduce<number>((n, v) => n + Number(v), 0) === s.current;
  const originsValid =
    s?.origins &&
    ['manual', 'classification', 'legacy', 'none'].every((k) => integer(s.origins[k])) &&
    Object.values(s.origins).reduce<number>((n, v) => n + Number(v), 0) === s.total;
  if (
    !totalsValid ||
    !countsValid ||
    !levelsValid ||
    !originsValid ||
    s.coverage !== (s.total ? s.current / s.total : null) ||
    !Array.isArray(result.rows) ||
    result.rows.length > 8 ||
    result.kind !== (input.kind || 'component') ||
    !integer(result.matching) ||
    result.matching > s.total ||
    !Number.isSafeInteger(result.page) ||
    result.page < 1 ||
    !Number.isSafeInteger(result.pages) ||
    result.pages < result.page
  )
    throw unavailable('semáforo');
  return result;
}
