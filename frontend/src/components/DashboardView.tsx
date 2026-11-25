import { useEffect, useRef, useState } from 'react';
import { Plus, RefreshCw, ChevronRight } from 'lucide-react';
import type { Evaluation } from '../types/hpi';
import { readSavedReport } from '../services/savedReports';
import { fetchReportOverview } from '../services/reportOverview';
import type { ReportOverview } from '../../../backend/src/local/report-overview';
import { peruDateTime } from '../../../shared/calendar-date';
import { normalizeOt } from '../utils/hpiRules';
import './report-overview.css';

type DashboardProps = {
  onCreate: () => void;
  onEdit: (r: Evaluation) => void;
  onViewAll: () => void;
  onViewLocal?: () => void;
  refreshKey: number;
};

export function DashboardView({ onCreate, onEdit, onViewAll, refreshKey }: DashboardProps) {
  const [data, setData] = useState<ReportOverview | null>(null);
  const [reload, setReload] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [loginRequired, setLoginRequired] = useState(false);
  const [openError, setOpenError] = useState('');
  const [busy, setBusy] = useState('');

  const openEpoch = useRef(0);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      openEpoch.current++;
    };
  }, []);

  useEffect(() => {
    const abort = new AbortController();
    setLoading(true);
    setError('');
    setLoginRequired(false);

    const run = async () => {
      try {
        const result = await fetchReportOverview({
          query: '',
          reason: '',
          page: 1,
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
    };

    run();
    return () => {
      abort.abort();
    };
  }, [reload, refreshKey]);

  const open = async (id: string) => {
    const epoch = ++openEpoch.current;
    setBusy(id);
    setOpenError('');
    try {
      const report = await readSavedReport(id);
      if (mounted.current && openEpoch.current === epoch) {
        onEdit(report);
      }
    } catch (e) {
      if (mounted.current && openEpoch.current === epoch) {
        setOpenError((e as Error).message);
      }
    } finally {
      if (mounted.current && openEpoch.current === epoch) setBusy('');
    }
  };

  const recentItems = data ? data.recent.slice(0, 5) : [];

  return (
    <div className="overview">
      <div className="page-head">
        <div>
          <div className="eyebrow">PANEL PRINCIPAL</div>
          <h1>Resumen</h1>
          <p>Vista general de informes técnicos y actividad reciente.</p>
        </div>
        <div className="overview-actions">
          <button
            type="button"
            className="outline"
            disabled={loading}
            onClick={() => setReload((n) => n + 1)}
            aria-label="Actualizar resumen"
            title="Actualizar datos"
          >
            <RefreshCw size={16} />
          </button>
          <button type="button" className="primary" onClick={onCreate}>
            <Plus size={17} /> Nueva evaluación
          </button>
        </div>
      </div>

      {error && (
        <p className="saved-report-error" role="alert">
          {error}{' '}
          {loginRequired ? (
            <a href="/ingreso/">Ingresar</a>
          ) : (
            <button type="button" onClick={() => setReload((n) => n + 1)}>
              Reintentar
            </button>
          )}
        </p>
      )}

      {openError && (
        <p className="saved-report-error" role="alert">
          {openError}
        </p>
      )}

      {/* Tarjetas métricas (KPIs principales) */}
      <div
        className="overview-stats"
        aria-busy={loading}
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: '16px',
          marginBottom: '24px',
        }}
      >
        <div className="overview-stat">
          <span
            style={{
              fontSize: '12px',
              fontWeight: 600,
              color: '#475569',
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
            }}
          >
            Total Informes
          </span>
          <strong style={{ fontSize: '36px', color: '#0f172a', fontWeight: 700, margin: '4px 0' }}>
            {data ? data.counts.reports : '—'}
          </strong>
          <small style={{ fontSize: '11px', color: '#64748b' }}>Registrados en el sistema</small>
        </div>

        <div className="overview-stat">
          <span
            style={{
              fontSize: '12px',
              fontWeight: 600,
              color: '#d97706',
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
            }}
          >
            Borradores
          </span>
          <strong style={{ fontSize: '36px', color: '#d97706', fontWeight: 700, margin: '4px 0' }}>
            {data ? data.counts.drafts : '—'}
          </strong>
          <small style={{ fontSize: '11px', color: '#64748b' }}>
            En proceso de captura o edición
          </small>
        </div>

        <div className="overview-stat">
          <span
            style={{
              fontSize: '12px',
              fontWeight: 600,
              color: '#059669',
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
            }}
          >
            Finalizados
          </span>
          <strong style={{ fontSize: '36px', color: '#059669', fontWeight: 700, margin: '4px 0' }}>
            {data ? data.counts.finalized : '—'}
          </strong>
          <small style={{ fontSize: '11px', color: '#64748b' }}>
            Listos para entrega o impresión
          </small>
        </div>
      </div>

      {/* Evaluaciones recientes */}
      <section className="section" style={{ marginTop: '16px' }}>
        <div
          className="section-head"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '14px',
          }}
        >
          <div>
            <h2 style={{ fontSize: '17px', fontWeight: 600, color: '#0f172a', margin: 0 }}>
              Evaluaciones recientes
            </h2>
            <p style={{ fontSize: '13px', color: '#64748b', margin: '2px 0 0' }}>
              Últimas 5 evaluaciones trabajadas en la plataforma.
            </p>
          </div>
          <button
            type="button"
            className="text-link"
            onClick={onViewAll}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              fontSize: '12px',
              fontWeight: 600,
              color: '#0284c7',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
            }}
          >
            Ver todas las evaluaciones <ChevronRight size={16} />
          </button>
        </div>

        {loading ? (
          <p
            role="status"
            style={{ padding: '24px 0', color: '#64748b', textAlign: 'center', fontSize: '13px' }}
          >
            Cargando evaluaciones recientes…
          </p>
        ) : recentItems.length > 0 ? (
          <div style={{ display: 'grid', gap: '10px' }}>
            {recentItems.map((row) => (
              <button
                key={row.id}
                type="button"
                className="overview-report-card"
                disabled={!!busy}
                onClick={() => void open(row.id)}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '14px 18px',
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '10px',
                  cursor: 'pointer',
                  textAlign: 'left',
                  width: '100%',
                }}
              >
                <div style={{ display: 'grid', gap: '4px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontWeight: 700, fontSize: '14px', color: '#0f172a' }}>
                      {row.documentCode}
                    </span>
                    <span style={{ color: '#64748b', fontSize: '12px' }}>
                      {row.ot ? `· OT ${normalizeOt(row.ot)}` : '· Sin OT'}
                    </span>
                    <span
                      style={{
                        fontSize: '11px',
                        background: row.editingStatus === 'finalizado' ? '#dcfce7' : '#f1f5f9',
                        color: row.editingStatus === 'finalizado' ? '#166534' : '#475569',
                        padding: '2px 8px',
                        borderRadius: '4px',
                        fontWeight: 600,
                      }}
                    >
                      {row.editingStatus === 'finalizado'
                        ? `Finalizado · Rev. ${String(row.revision || 1).padStart(2, '0')}`
                        : 'Borrador'}
                    </span>
                  </div>
                  <div style={{ fontSize: '12px', color: '#64748b' }}>
                    {row.cliente || 'Sin cliente asignado'}
                    {row.title ? ` · ${row.title}` : ''}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div style={{ textAlign: 'right' }}>
                    <div>
                      <span
                        className={`status ${
                          row.editingStatus === 'finalizado' ? 'status-approved' : 'status-draft'
                        }`}
                        style={{ fontSize: '11px', padding: '3px 9px' }}
                      >
                        {row.editingStatus === 'finalizado' ? 'Finalizado' : 'Borrador'}
                      </span>
                    </div>
                    <small
                      style={{
                        fontSize: '11px',
                        color: '#94a3b8',
                        display: 'block',
                        marginTop: '3px',
                      }}
                    >
                      {peruDateTime(new Date(row.savedAt))}
                    </small>
                  </div>
                  <ChevronRight size={18} style={{ color: '#94a3b8' }} />
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div
            style={{
              padding: '36px 16px',
              textAlign: 'center',
              color: '#64748b',
              fontSize: '13px',
              background: '#f8fafc',
              borderRadius: '8px',
              border: '1px dashed #cbd5e1',
            }}
          >
            Aún no hay evaluaciones registradas en el sistema.
          </div>
        )}
      </section>

      {busy && (
        <p role="status" style={{ marginTop: '12px', color: '#0284c7', fontSize: '13px' }}>
          Abriendo evaluación…
        </p>
      )}
    </div>
  );
}
