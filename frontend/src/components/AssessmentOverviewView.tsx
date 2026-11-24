import { useEffect, useRef, useState } from 'react';
import { ChevronRight, RefreshCw } from 'lucide-react';
import { fetchAssessmentOverview } from '../services/reportOverview';
import { readSavedReport } from '../services/savedReports';
import type { Evaluation } from '../types/hpi';
import {
  assessmentStateLabels,
  assessmentOriginLabels,
  assessmentBucketLabels,
  type AssessmentKind,
  type AssessmentState,
  type AssessmentOrigin,
  type AssessmentBucket,
  type AssessmentRow,
  type AssessmentOverview,
} from '../../../backend/src/local/report-overview';
import { assessmentFill } from '../../../shared/cylinder-viewer';
import { peruDateTime } from '../../../shared/calendar-date';
import { OverviewEvidence } from './OverviewEvidence';
import './assessment-overview.css';
export function AssessmentOverviewView({
  onView,
  onEdit,
  refreshKey,
}: {
  onView: (r: Evaluation) => void;
  onEdit: (r: Evaluation) => void;
  refreshKey: number;
}) {
  const [kind, setKind] = useState<AssessmentKind>('component'),
    [query, setQuery] = useState(''),
    [state, setState] = useState<AssessmentState | ''>(''),
    [origin, setOrigin] = useState<AssessmentOrigin | ''>(''),
    [bucket, setBucket] = useState<AssessmentBucket | ''>(''),
    [page, setPage] = useState(1),
    [reload, setReload] = useState(0);
  const [data, setData] = useState<AssessmentOverview | null>(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(''),
    [loginRequired, setLoginRequired] = useState(false),
    [openError, setOpenError] = useState(''),
    [busy, setBusy] = useState(false),
    [detail, setDetail] = useState<{
      report: Evaluation;
      componentId: string;
      pointId?: string;
    } | null>(null);
  const mounted = useRef(true),
    epoch = useRef(0),
    pager = useRef<HTMLDivElement>(null),
    focus = useRef('');
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      epoch.current++;
    };
  }, []);
  useEffect(() => {
    if (data && focus.current) {
      (
        pager.current?.querySelector<HTMLButtonElement>(
          'button[data-page=' + focus.current + ']:not(:disabled)',
        ) || pager.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')
      )?.focus();
      focus.current = '';
    }
  }, [data]);
  useEffect(() => {
    const abort = new AbortController();
    setLoading(true);
    setData(null);
    setError('');
    setLoginRequired(false);
    const timer = setTimeout(
      async () => {
        try {
          const result = await fetchAssessmentOverview({
            kind,
            query,
            page,
            state: state || undefined,
            origin: origin || undefined,
            bucket: bucket || undefined,
            signal: AbortSignal.any([abort.signal, AbortSignal.timeout(10000)]),
          });
          if (!abort.signal.aborted) setData(result);
        } catch (e) {
          if (!abort.signal.aborted) {
            setError((e as Error).message);
            setLoginRequired((e as Error & { status?: number }).status === 401);
          }
        } finally {
          if (!abort.signal.aborted) setLoading(false);
        }
      },
      query ? 250 : 0,
    );
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [kind, query, state, origin, bucket, page, reload, refreshKey]);
  const open = async (row: AssessmentRow) => {
    const request = ++epoch.current;
    setBusy(true);
    setOpenError('');
    try {
      const report = await readSavedReport(row.id);
      if (mounted.current && request === epoch.current) {
        if (row.componentId)
          setDetail({ report, componentId: row.componentId, pointId: row.pointId || undefined });
        else onView(report);
      }
    } catch (e) {
      if (mounted.current && request === epoch.current) setOpenError((e as Error).message);
    } finally {
      if (mounted.current && request === epoch.current) setBusy(false);
    }
  };
  const changeKind = (next: AssessmentKind) => {
    setKind(next);
    setPage(1);
    setState('');
    setOrigin('');
    setBucket('');
  };
  const setFilter = (value: AssessmentBucket) => {
    setBucket(bucket === value ? '' : value);
    setState('');
    setPage(1);
  };
  const fill = (value: AssessmentBucket) =>
    assessmentFill(
      value === 'mixed' ? ['minor', 'work'] : value === 'pending' ? ['pending'] : [value],
    );
  return (
    <section className="assessment-overview">
      <div className="page-head">
        <div>
          <h1>Semáforo</h1>
          {data && <p>Decisiones guardadas · {peruDateTime(new Date(data.asOf))}</p>}
        </div>
        <button
          className="outline"
          aria-label="Actualizar semáforo"
          disabled={loading}
          onClick={() => setReload((n) => n + 1)}
        >
          <RefreshCw size={16} />
        </button>
      </div>
      <div className="assessment-kind" aria-label="Tipo de decisión">
        <button aria-pressed={kind === 'component'} onClick={() => changeKind('component')}>
          Piezas{data ? ' · ' + data.totals.components : ''}
        </button>
        <button aria-pressed={kind === 'point'} onClick={() => changeKind('point')}>
          Puntos{data ? ' · ' + data.totals.points : ''}
        </button>
      </div>
      <div className="assessment-filters">
        <input
          type="search"
          aria-label="Buscar decisiones guardadas"
          placeholder="Buscar informe, OT, cliente o pieza…"
          maxLength={160}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(1);
          }}
        />
        <label>
          <span>Estado</span>
          <select
            aria-label="Estado de la decisión"
            value={state}
            onChange={(e) => {
              setState(e.target.value as AssessmentState | '');
              if (e.target.value !== 'current') setBucket('');
              setPage(1);
            }}
          >
            <option value="">Todos</option>
            {Object.entries(assessmentStateLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Origen</span>
          <select
            aria-label="Origen de la decisión"
            value={origin}
            onChange={(e) => {
              setOrigin(e.target.value as AssessmentOrigin | '');
              setPage(1);
            }}
          >
            <option value="">Todos</option>
            {Object.entries(assessmentOriginLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
                {data ? ' · ' + data.summary.origins[value as AssessmentOrigin] : ''}
              </option>
            ))}
          </select>
        </label>
      </div>
      {error && (
        <p role="alert" className="saved-report-error">
          {error}{' '}
          {loginRequired ? (
            <a href="/ingreso/">Ingresar</a>
          ) : (
            <button onClick={() => setReload((n) => n + 1)}>Reintentar</button>
          )}
        </p>
      )}
      {openError && (
        <p role="alert" className="saved-report-error">
          {openError}
        </p>
      )}
      {loading && <p role="status">Consultando decisiones…</p>}
      {data && (
        <>
          <div className="assessment-stats">
            <div>
              <span>Cobertura vigente</span>
              <strong>
                {data.summary.coverage === null
                  ? '—'
                  : Math.round(data.summary.coverage * 100) + '%'}
              </strong>
              <small>
                {data.summary.current} de {data.summary.total}{' '}
                {kind === 'component' ? 'piezas' : 'puntos'} en esta búsqueda
              </small>
            </div>
            <button
              aria-pressed={state === 'stale'}
              onClick={() => {
                setState(state === 'stale' ? '' : 'stale');
                setBucket('');
                setPage(1);
              }}
            >
              <span>Por actualizar</span>
              <strong>{data.summary.stale}</strong>
            </button>
            <button
              aria-pressed={state === 'unclassified'}
              onClick={() => {
                setState(state === 'unclassified' ? '' : 'unclassified');
                setBucket('');
                setPage(1);
              }}
            >
              <span>Sin clasificar</span>
              <strong>{data.summary.unclassified}</strong>
            </button>
          </div>
          <div
            className="assessment-coverage"
            role="img"
            aria-label={'Cobertura vigente: ' + data.summary.current + ' de ' + data.summary.total}
          >
            <span style={{ width: (data.summary.coverage || 0) * 100 + '%' }} />
          </div>
          <p className="assessment-scope-note">
            Cobertura de captura; no indica precisión ni aprobación técnica.
          </p>
          <div className="assessment-buckets" aria-label="Niveles vigentes">
            {(['good', 'minor', 'work', 'mixed'] as const).map((value) => (
              <button aria-pressed={bucket === value} key={value} onClick={() => setFilter(value)}>
                <i style={{ background: fill(value) }} />
                {assessmentBucketLabels[value]}
                <b>{data.summary.levels[value]}</b>
              </button>
            ))}
            {bucket && (
              <button
                className="text-link"
                onClick={() => {
                  setBucket('');
                  setPage(1);
                }}
              >
                Quitar filtro de nivel
              </button>
            )}
          </div>
          <div className="assessment-results">
            <p className="overview-list-count">
              {data.rows.length} de {data.matching} decisiones
            </p>
            {!data.rows.length ? (
              <p className="overview-empty">
                {data.summary.total
                  ? 'No hay decisiones con estos filtros.'
                  : 'No hay ' +
                    (kind === 'component' ? 'piezas' : 'puntos') +
                    ' con esta búsqueda.'}
              </p>
            ) : (
              <div className="assessment-rows">
                {data.rows.map((row) => (
                  <button
                    className="assessment-row"
                    key={row.id + ':' + row.componentId + ':' + row.pointId}
                    disabled={busy}
                    onClick={() => void open(row)}
                  >
                    <span className="assessment-row-title">
                      <b>{row.label}</b>
                      <ChevronRight size={16} />
                    </span>
                    <span className="assessment-row-meta">
                      {row.documentCode} · OT {row.ot || 'pendiente'} · V{row.revision} ·{' '}
                      {row.cliente || 'Sin cliente'}
                    </span>
                    <span className="assessment-row-tags">
                      <span>
                        <i style={{ background: fill(row.bucket) }} />
                        {row.state === 'current'
                          ? assessmentBucketLabels[row.bucket]
                          : assessmentStateLabels[row.state]}
                      </span>
                      <span>{assessmentOriginLabels[row.origin]}</span>
                      {row.inherited && <span>Heredada de la pieza</span>}
                      <span>
                        {row.photoCount} {row.photoCount === 1 ? 'foto' : 'fotos'}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            )}
            <div className="overview-pagination" ref={pager} aria-label="Página de decisiones">
              <button
                className="outline"
                data-page="prev"
                disabled={data.page <= 1}
                onClick={() => {
                  focus.current = 'prev';
                  setPage(data.page - 1);
                }}
              >
                Anterior
              </button>
              <span role="status">
                {data.page} / {data.pages}
              </span>
              <button
                className="outline"
                data-page="next"
                disabled={data.page >= data.pages}
                onClick={() => {
                  focus.current = 'next';
                  setPage(data.page + 1);
                }}
              >
                Siguiente
              </button>
            </div>
          </div>
        </>
      )}
      {busy && <p role="status">Abriendo evidencia guardada…</p>}
      {detail && (
        <OverviewEvidence
          report={detail.report}
          componentId={detail.componentId}
          initialPointId={detail.pointId}
          onClose={() => setDetail(null)}
          onView={() => {
            setDetail(null);
            onView(detail.report);
          }}
          onEdit={() => {
            setDetail(null);
            onEdit(detail.report);
          }}
        />
      )}
    </section>
  );
}
