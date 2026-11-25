// Pure projection contract shared with the worker UI; no PostgreSQL or browser dependencies.
export type OverviewReason =
  'components' | 'photos' | 'observation' | 'recommendation' | 'classification';
export const overviewReasonLabels: Record<OverviewReason, string> = {
  components: 'Sin piezas',
  photos: 'Sin fotos',
  observation: 'Sin observación',
  recommendation: 'Sin recomendación',
  classification: 'Sin clasificación vigente',
};
export type DecisionSource = {
  type: 'manual' | 'classification';
  runId?: string;
  status?: 'current' | 'stale';
};
export type DecisionProjection = {
  assessment?: string;
  levels?: string[];
  stale?: boolean;
  independent?: boolean;
  source?: DecisionSource | null;
};
export type OverviewComponent = DecisionProjection & {
  id: string;
  label: string;
  photoCount: number;
  hasObservation: boolean;
  hasRecommendation: boolean;
  stale: boolean;
};
export type OverviewReport = {
  id: string;
  documentCode: string;
  revision: number;
  savedAt: string;
  editingStatus: 'borrador' | 'finalizado';
  ot: string;
  cliente: string;
  title: string;
};
export type OverviewPoint = DecisionProjection & {
  id: string;
  number: number;
  componentId: string | null;
  photoCount: number;
};
export type OverviewProjection = OverviewReport & {
  components: OverviewComponent[];
  arrivalPhotos: number;
  points: number;
  pointDetails?: OverviewPoint[];
  legacyRunId?: string | null;
};
export type OverviewPending = OverviewReport & {
  componentId: string | null;
  label: string;
  reasons: OverviewReason[];
  photoCount: number;
};
export type ReportOverview = {
  asOf: string;
  counts: {
    reports: number;
    drafts: number;
    finalized: number;
    components: number;
    photos: number;
    points: number;
    pendingComponents: number;
    withoutComponents: number;
  };
  recent: OverviewReport[];
  pending: OverviewPending[];
  pendingTotal: number;
  pendingMatching: number;
  pendingPage: number;
  pendingPages: number;
  limits: { recent: number; pending: number };
};
export function buildReportOverview(
  rows: OverviewProjection[],
  asOf: string,
  query = '',
  reason: OverviewReason | '' = '',
  page = 1,
): ReportOverview {
  const counts = {
    reports: rows.length,
    drafts: 0,
    finalized: 0,
    components: 0,
    photos: 0,
    points: 0,
    pendingComponents: 0,
    withoutComponents: 0,
  };
  const pending: OverviewPending[] = [],
    reports: OverviewReport[] = [];
  const ordered = [...rows].sort(
    (a, b) => b.savedAt.localeCompare(a.savedAt) || a.id.localeCompare(b.id),
  );
  for (const row of ordered) {
    const { components, arrivalPhotos, points } = row,
      report = reportMetadata(row);
    reports.push(report);
    counts[row.editingStatus === 'finalizado' ? 'finalized' : 'drafts']++;
    counts.components += components.length;
    counts.photos += arrivalPhotos;
    counts.points += points;
    if (!components.length) {
      counts.withoutComponents++;
      pending.push({
        ...report,
        componentId: null,
        label: 'Informe',
        reasons: ['components'],
        photoCount: 0,
      });
    }
    for (const c of components) {
      counts.photos += c.photoCount;
      const reasons: OverviewReason[] = [];
      if (!c.photoCount) reasons.push('photos');
      if (!c.hasObservation) reasons.push('observation');
      if (!c.hasRecommendation) reasons.push('recommendation');
      if (c.stale || !['good', 'minor', 'work'].includes(c.assessment || ''))
        reasons.push('classification');
      if (reasons.length) {
        counts.pendingComponents++;
        pending.push({
          ...report,
          componentId: c.id,
          label: compactPieceLabel(c.label) || 'Pieza',
          reasons,
          photoCount: c.photoCount,
        });
      }
    }
  }
  const normalize = (s: string) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLocaleLowerCase('es');
  const needle = normalize(query.trim());
  const matches = (r: OverviewReport, label = '') =>
    normalize([r.documentCode, r.ot, r.cliente, r.title, label].join(' ')).includes(needle);
  const matching = pending.filter(
    (r) => matches(r, r.label) && (!reason || r.reasons.includes(reason)),
  );
  const matchedReports = new Set(
    ordered.filter((r) => matches(r, r.components.map((c) => c.label).join(' '))).map((r) => r.id),
  );
  const pendingPages = Math.max(1, Math.ceil(matching.length / 8)),
    pendingPage = Math.min(pendingPages, Number.isSafeInteger(page) && page > 0 ? page : 1),
    start = (pendingPage - 1) * 8;
  return {
    asOf,
    counts,
    recent: reports.filter((r) => matchedReports.has(r.id)).slice(0, 8),
    pending: matching.slice(start, start + 8),
    pendingTotal: pending.length,
    pendingMatching: matching.length,
    pendingPage,
    pendingPages,
    limits: { recent: 8, pending: 8 },
  };
}

function reportMetadata(row: OverviewReport): OverviewReport {
  return {
    id: row.id,
    documentCode: row.documentCode,
    revision: row.revision,
    savedAt: row.savedAt,
    editingStatus: row.editingStatus,
    ot: row.ot,
    cliente: row.cliente,
    title: row.title,
  };
}
const normalized = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLocaleLowerCase('es');
export function compactPieceLabel(label: string) {
  const chunks = label
    .split(' · ')
    .map((s) => s.trim())
    .filter(Boolean);
  return chunks
    .filter(
      (value, index) =>
        !chunks
          .slice(0, index)
          .some((previous) =>
            previous.split('/').some((alias) => normalized(alias) === normalized(value)),
          ),
    )
    .join(' · ');
}
export type AssessmentKind = 'component' | 'point';
export type AssessmentState = 'current' | 'stale' | 'unclassified';
export type AssessmentOrigin = 'manual' | 'classification' | 'legacy' | 'none';
export type AssessmentBucket = 'good' | 'minor' | 'work' | 'mixed' | 'pending';
export const assessmentStateLabels: Record<AssessmentState, string> = {
  current: 'Vigente',
  stale: 'Por actualizar',
  unclassified: 'Sin clasificar',
};
export const assessmentOriginLabels: Record<AssessmentOrigin, string> = {
  manual: 'Manual',
  classification: 'Clasificación',
  legacy: 'Sin procedencia',
  none: 'Sin decisión',
};
export const assessmentBucketLabels: Record<AssessmentBucket, string> = {
  good: 'Buen estado',
  minor: 'Trabajo menor',
  work: 'Requiere trabajo',
  mixed: 'Menor + trabajo',
  pending: 'Pendiente',
};
export type AssessmentRow = OverviewReport & {
  kind: AssessmentKind;
  componentId: string | null;
  pointId: string | null;
  label: string;
  photoCount: number;
  levels: ('good' | 'minor' | 'work')[];
  state: AssessmentState;
  origin: AssessmentOrigin;
  bucket: AssessmentBucket;
  inherited: boolean;
  runId?: string;
};
export type AssessmentQuery = {
  kind?: AssessmentKind;
  query?: string;
  state?: AssessmentState;
  origin?: AssessmentOrigin;
  bucket?: AssessmentBucket;
  page?: number;
};
export type AssessmentOverview = {
  asOf: string;
  kind: AssessmentKind;
  totals: { components: number; points: number };
  summary: {
    total: number;
    current: number;
    stale: number;
    unclassified: number;
    coverage: number | null;
    levels: Record<'good' | 'minor' | 'work' | 'mixed', number>;
    origins: Record<AssessmentOrigin, number>;
  };
  rows: AssessmentRow[];
  matching: number;
  page: number;
  pages: number;
  pageSize: number;
};
function savedDecision(value: DecisionProjection, legacyRunId?: string | null) {
  const source =
    value.source ||
    (legacyRunId
      ? { type: 'classification' as const, runId: legacyRunId, status: 'current' as const }
      : undefined);
  const raw = value.levels?.length ? value.levels : value.assessment ? [value.assessment] : [];
  const valid =
    raw.length > 0 &&
    raw.length <= 2 &&
    new Set(raw).size === raw.length &&
    raw.every((v) => ['good', 'minor', 'work'].includes(v)) &&
    !(raw.includes('good') && raw.length > 1);
  const state: AssessmentState =
    source?.status === 'stale' || value.stale ? 'stale' : valid ? 'current' : 'unclassified';
  const levels =
    state === 'current' ? (['good', 'minor', 'work'] as const).filter((v) => raw.includes(v)) : [];
  const origin: AssessmentOrigin =
    source?.type === 'manual'
      ? 'manual'
      : source?.type === 'classification'
        ? 'classification'
        : valid
          ? 'legacy'
          : 'none';
  const bucket: AssessmentBucket =
    state !== 'current' ? 'pending' : levels.length === 2 ? 'mixed' : levels[0];
  return {
    levels,
    state,
    origin,
    bucket,
    ...(source?.type === 'classification' && source.runId ? { runId: source.runId } : {}),
  };
}
export function buildAssessmentOverview(
  reports: OverviewProjection[],
  asOf: string,
  query: AssessmentQuery = {},
): AssessmentOverview {
  const kind = query.kind || 'component',
    rows: AssessmentRow[] = [],
    totals = { components: 0, points: 0 };
  const ordered = [...reports].sort(
    (a, b) => b.savedAt.localeCompare(a.savedAt) || a.id.localeCompare(b.id),
  );
  for (const report of ordered) {
    const metadata = reportMetadata(report);
    totals.components += report.components.length;
    totals.points += (report.pointDetails || []).length;
    if (kind === 'component')
      for (const c of report.components)
        rows.push({
          ...metadata,
          kind,
          componentId: c.id,
          pointId: null,
          label: compactPieceLabel(c.label) || 'Pieza',
          photoCount: c.photoCount,
          inherited: false,
          ...savedDecision(c, report.legacyRunId),
        });
    else
      for (const p of report.pointDetails || []) {
        const c = report.components.find((c) => c.id === p.componentId),
          own = !!p.assessment || p.independent === true || (!!report.legacyRunId && !p.source);
        rows.push({
          ...metadata,
          kind,
          componentId: p.componentId,
          pointId: p.id,
          label:
            (compactPieceLabel(c?.label || '') || 'Sin pieza vinculada') + ' · Punto ' + p.number,
          photoCount: p.photoCount,
          inherited: !own && !!c && !!(c.assessment || c.levels?.length || c.source),
          ...savedDecision(own ? p : c || p, report.legacyRunId),
        });
      }
  }
  const needle = normalized(query.query || ''),
    scope = rows.filter((r) =>
      normalized([r.documentCode, r.ot, r.cliente, r.title, r.label].join(' ')).includes(needle),
    );
  const summary: AssessmentOverview['summary'] = {
    total: scope.length,
    current: 0,
    stale: 0,
    unclassified: 0,
    coverage: null,
    levels: { good: 0, minor: 0, work: 0, mixed: 0 },
    origins: { manual: 0, classification: 0, legacy: 0, none: 0 },
  };
  for (const r of scope) {
    summary[r.state]++;
    summary.origins[r.origin]++;
    if (r.state === 'current' && r.bucket !== 'pending') summary.levels[r.bucket]++;
  }
  summary.coverage = summary.total ? summary.current / summary.total : null;
  const matching = scope.filter(
    (r) =>
      (!query.state || r.state === query.state) &&
      (!query.origin || r.origin === query.origin) &&
      (!query.bucket || r.bucket === query.bucket),
  );
  const pages = Math.max(1, Math.ceil(matching.length / 8)),
    requested = Number.isSafeInteger(query.page) && Number(query.page) > 0 ? Number(query.page) : 1,
    page = Math.min(pages, requested);
  return {
    asOf,
    kind,
    totals,
    summary,
    rows: matching.slice((page - 1) * 8, page * 8),
    matching: matching.length,
    page,
    pages,
    pageSize: 8,
  };
}
