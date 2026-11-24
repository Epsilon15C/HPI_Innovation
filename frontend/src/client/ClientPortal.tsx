import { useEffect, useMemo, useRef, useState } from 'react';
import type { Evaluation, PhotoItem } from '../types/hpi';
import { peruDateTime } from '../../../shared/calendar-date';
import {
  clientReportPhotos,
  selectClientPhotos,
  type ClientPhotoEntry,
} from '../../../shared/client-report-presentation';
import { ClientPhotoDetail } from './ClientPhotoDetail';
import { photoDisplayRotation, photoImageFrame } from '../../../shared/photo-presentation';
import { ClientDashboard } from './ClientDashboard';
import { useTabMotion } from '../components/useReportMotion';
import {
  Download,
  ExternalLink,
  FileText,
  ZoomIn,
  Camera,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { DeferredNotice, deferredComponent } from '../components/DeferredFeature';
import type { CadModelViewerProps } from '../components/CadModelViewer';

import './client-portal.css';

const CadModelViewer = deferredComponent<CadModelViewerProps>(
  () => import('../components/CadModelViewer'),
  (_props, failed, retry) => <DeferredNotice name="el visor 3D" failed={failed} retry={retry} />,
);

function backQuery() {
  const params = new URLSearchParams(location.search);
  params.delete('modo');
  return params.size ? '?' + params : '';
}

type Package = {
  preview: boolean;
  assetBase: string;
  report: Evaluation;
  delivery: {
    revision: number;
    clientName: string;
    createdAt?: string;
    expiresAt?: string;
  };
  pdfUrl: string | null;
};

async function json(response: Response) {
  const value = await response.json();
  if (!response.ok) throw new Error(value.error || 'No se pudo abrir el informe');
  return value;
}

function renderBulletList(text: string) {
  if (!text) return null;
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => line.replace(/^[-*•–—]\s*/, ''));

  if (!lines.length) return null;

  return (
    <ul className="client-card-list">
      {lines.map((line, idx) => (
        <li key={idx}>{line}</li>
      ))}
    </ul>
  );
}

function ReportPhoto({
  entry,
  isThumb = false,
}: {
  entry: ClientPhotoEntry<PhotoItem>;
  isThumb?: boolean;
}) {
  const rotation = photoDisplayRotation(entry.photo);
  const frame = photoImageFrame({ x: 0, y: 0, width: 420, height: 280 }, rotation);
  return (
    <div className={`client-photo-canvas ${isThumb ? 'is-thumb' : ''}`}>
      <svg
        viewBox="0 0 420 280"
        role="img"
        aria-label={entry.photo.nombre}
        className="client-photo-svg"
        preserveAspectRatio="xMidYMid slice"
      >
        <image
          href={entry.photo.dataUrl}
          x={frame.x}
          y={frame.y}
          width={frame.width}
          height={frame.height}
          preserveAspectRatio="xMidYMid slice"
          transform={`rotate(${frame.rotation} ${frame.cx} ${frame.cy})`}
        />
      </svg>
    </div>
  );
}

function ComponentGallery({
  entries,
  onOpen,
}: {
  entries: ClientPhotoEntry<PhotoItem>[];
  onOpen: (photo: PhotoItem) => void;
}) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const activeIndex = selectedIndex < entries.length ? selectedIndex : 0;
  const activeEntry = entries[activeIndex];

  if (!entries.length) return null;

  return (
    <div className="client-component-gallery">
      <div className="client-gallery-main">
        <button
          type="button"
          className="client-main-photo-btn"
          onClick={() => onOpen(activeEntry.photo)}
          title="Clic para ampliar en alta resolución"
          aria-label={`Ampliar fotografía: ${activeEntry.photo.nombre || activeEntry.componentLabel}`}
        >
          <ReportPhoto entry={activeEntry} />
          <div className="client-photo-overlay-badge">
            <ZoomIn size={14} />
            <span>Ver foto completa</span>
          </div>
          {entries.length > 1 && (
            <span className="client-photo-counter-badge">
              {activeIndex + 1} / {entries.length}
            </span>
          )}
        </button>
      </div>

      {entries.length > 1 && (
        <div
          className="client-gallery-thumbs"
          role="tablist"
          aria-label="Fotografías del componente"
        >
          {entries.map((entry, idx) => {
            const isSelected = idx === activeIndex;
            return (
              <button
                key={entry.key}
                type="button"
                role="tab"
                aria-selected={isSelected}
                className={`client-gallery-thumb-btn ${isSelected ? 'is-active' : ''}`}
                onClick={() => {
                  if (isSelected) {
                    onOpen(entry.photo);
                  } else {
                    setSelectedIndex(idx);
                  }
                }}
                title={`Ver fotografía ${idx + 1}${entry.photo.nombre ? ': ' + entry.photo.nombre : ''}`}
              >
                <ReportPhoto entry={entry} isThumb />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function ClientPortal() {
  return location.pathname.startsWith('/cliente/panel/') ? <ClientDashboard /> : <ClientReport />;
}

export function ClientReport({
  portalId,
  deliveryId: portalDeliveryId,
}: {
  portalId?: string;
  deliveryId?: string;
} = {}) {
  const [data, setData] = useState<Package | null>(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'inspeccion' | 'resumen' | 'informe'>('resumen');
  const [photo, setPhoto] = useState<PhotoItem | null>(null);

  const tabRef = useRef<HTMLElement>(null);
  useTabMotion(tabRef, tab + ':' + (data?.delivery.revision || ''));

  useEffect(() => {
    const abort = new AbortController();
    (async () => {
      try {
        const token = new URLSearchParams(location.hash.slice(1)).get('entrega');
        const preview = new URLSearchParams(location.search).get('vista');
        let deliveryId = location.pathname.match(/^\/cliente\/([a-f0-9-]{36})\/?$/)?.[1];

        if (token) {
          const session = await json(
            await fetch('/api/client/session', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ token }),
              signal: abort.signal,
            }),
          );
          deliveryId = session.deliveryId;
          history.replaceState(null, '', '/cliente/' + deliveryId + '/');
        }

        if (!preview && !deliveryId && !portalId) {
          throw new Error('Abre el enlace de entrega de tu informe.');
        }

        const value = await json(
          await fetch(
            portalId
              ? '/api/client-portal/' + portalId + '/deliveries/' + portalDeliveryId + '/report'
              : preview
                ? '/api/local/saved-evaluations/' + encodeURIComponent(preview) + '/client-preview'
                : '/api/client/' + deliveryId + '/report',
            { signal: abort.signal, cache: 'no-store' },
          ),
        );

        if (!abort.signal.aborted) setData(value);
      } catch (e) {
        if (!abort.signal.aborted) setError((e as Error).message);
      }
    })();
    return () => abort.abort();
  }, []);

  const report = data?.report;
  const photos = useMemo(() => (report ? clientReportPhotos(report) : []), [report]);

  const hasCadModel = Boolean(
    report?.cadModel && (report.cadModel.dataUrl || report.cadModel.fileUrl),
  );

  useEffect(() => {
    if (hasCadModel) {
      setTab('inspeccion');
    } else {
      setTab('resumen');
    }
  }, [hasCadModel]);

  const availableTabs = useMemo(() => {
    const list: [string, string][] = [];
    if (hasCadModel) {
      list.push(['inspeccion', 'Inspección 3D']);
    }
    list.push(['resumen', 'Resumen']);
    list.push(['informe', 'Informe']);
    return list;
  }, [hasCadModel]);

  const componentAssessments = useMemo(() => {
    const map: Record<string, 'good' | 'minor' | 'work' | 'pending'> = {};
    (report?.componentesEvaluados || []).forEach((c) => {
      const norm = c.tipo
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
      let key = '';
      if (norm.includes('camisa') || norm.includes('cilindro') || norm.includes('tubo'))
        key = 'camisa';
      else if (norm.includes('vastago') || norm.includes('vástago')) key = 'vastago';
      else if (
        norm.includes('tapa posterior') ||
        norm.includes('tapa fondo') ||
        norm.includes('culata')
      )
        key = 'tapa_posterior';
      else if (norm.includes('tapa') || norm.includes('cabezal') || norm.includes('delantera'))
        key = 'tapa';
      else if (norm.includes('piston') || norm.includes('pistón') || norm.includes('embolo'))
        key = 'piston';
      else if (norm.includes('sobretapa') || norm.includes('sobre-tapa')) key = 'sobretapa';
      else if (norm.includes('intermedio')) key = 'intermedio';

      if (key) {
        map[key] = (c.workAssessment as any) || 'pending';
      }
    });
    return map;
  }, [report?.componentesEvaluados]);

  const title = report?.descripcion || 'Informe de evaluación';
  const facts = report
    ? [
        ['Cliente', report.cliente],
        ['Marca / modelo', [report.marca, report.modelo].filter(Boolean).join(' · ')],
        ['Evaluación', report.fecha?.split('-').reverse().join('/')],
      ].filter(([, value]) => value)
    : [];

  return (
    <div className="client-portal client-report client-inspection-report is-inspecting">
      <header className="client-header">
        <img src="/cliente/brand/hpi-logo.png" alt="HPI Manufacturing" />
        <div>
          <span>Informes técnicos</span>
          <strong>{data?.delivery.clientName || 'Portal de clientes'}</strong>
        </div>
        {portalId && (
          <a
            className="client-back outline"
            href={'/cliente/panel/' + portalId + '/' + backQuery()}
          >
            Mis informes
          </a>
        )}
        {data?.preview && <span className="client-preview-badge">Vista previa</span>}
      </header>

      {error ? (
        <main className="client-empty">
          <h1>No se pudo abrir este informe</h1>
          <p role="alert">{error}</p>
          <p>Solicita un enlace vigente a HPI.</p>
        </main>
      ) : !report ? (
        <main className="client-empty">
          <p role="status">Abriendo tu informe…</p>
        </main>
      ) : (
        <main className="client-main">
          <section className="client-hero without-photo" aria-labelledby="client-report-title">
            <div className="client-identity">
              <p className="client-eyebrow">Informe de evaluación</p>
              <h1 id="client-report-title">{title}</h1>
              <div className="client-document-line">
                <strong>OT {report.ot}</strong>
                <span>
                  {report.documentCode} · V{String(data!.delivery.revision).padStart(4, '0')}
                </span>
              </div>
              {facts.length > 0 && (
                <dl className="client-report-facts">
                  {facts.map(([label, value]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
              )}

              {data?.delivery.createdAt && (
                <p className="client-date">
                  Entregado el {peruDateTime(new Date(data.delivery.createdAt))}
                </p>
              )}
            </div>
          </section>

          <nav ref={tabRef} className="client-tabs" aria-label="Vista del informe">
            {availableTabs.map(([id, label]) => (
              <button key={id} aria-pressed={tab === id} onClick={() => setTab(id as any)}>
                {label}
              </button>
            ))}
          </nav>

          {tab === 'inspeccion' && hasCadModel && report.cadModel && (
            <div className="client-inspection-wrapper">
              <div className="client-cad-container" style={{ marginBottom: '24px' }}>
                <CadModelViewer
                  src={report.cadModel.dataUrl || report.cadModel.fileUrl || ''}
                  filename={report.cadModel.filename}
                  assessments={componentAssessments}
                  components={report.componentesEvaluados}
                  renderMode="assessment"
                  height="540px"
                  showControls
                />
                {(report.cadModel.designer ||
                  report.cadModel.software ||
                  report.cadModel.notes ||
                  report.cadModel.drawingCode) && (
                  <div
                    style={{
                      marginTop: '10px',
                      padding: '10px 14px',
                      background: '#ffffff',
                      border: '1px solid #e2e8f0',
                      borderRadius: '6px',
                      fontSize: '12px',
                      color: '#475569',
                      display: 'flex',
                      gap: '16px',
                      flexWrap: 'wrap',
                    }}
                  >
                    {report.cadModel.drawingCode && (
                      <span>
                        Plano / Ensamble:{' '}
                        <strong style={{ color: '#0f172a' }}>{report.cadModel.drawingCode}</strong>
                      </span>
                    )}
                    {report.cadModel.software && (
                      <span>
                        Software: <strong>{report.cadModel.software}</strong>
                      </span>
                    )}
                    {report.cadModel.designer && (
                      <span>
                        Proyectista: <strong>{report.cadModel.designer}</strong>
                      </span>
                    )}
                    {report.cadModel.notes && (
                      <span>
                        Observaciones: <em>{report.cadModel.notes}</em>
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'resumen' && (
            <>
              <section className="client-findings" aria-labelledby="client-findings-title">
                <div className="client-section-heading">
                  <h2 id="client-findings-title">Componentes evaluados</h2>
                  <span className="client-component-total-badge">
                    {report.componentesEvaluados.length}{' '}
                    {report.componentesEvaluados.length === 1
                      ? 'componente inspeccionado'
                      : 'componentes inspeccionados'}
                  </span>
                </div>
                {report.componentesEvaluados.map((component, index) => {
                  const entries = selectClientPhotos(photos, component.id);
                  return (
                    <article
                      key={component.id}
                      className={
                        'client-component-card' + (!entries.length ? ' without-photo' : '')
                      }
                    >
                      <header className="client-card-header">
                        <div className="client-card-header-main">
                          <span className="client-card-num">
                            {String(index + 1).padStart(2, '0')}
                          </span>
                          <h3 className="client-card-title">
                            {component.tipo}
                            {component.posicion ? (
                              <span className="client-card-pos"> · {component.posicion}</span>
                            ) : null}
                          </h3>
                        </div>
                        {entries.length > 0 && (
                          <div className="client-card-photo-count">
                            <Camera size={14} />
                            <span>
                              {entries.length} {entries.length === 1 ? 'fotografía' : 'fotografías'}
                            </span>
                          </div>
                        )}
                      </header>

                      <div className="client-card-body">
                        {entries.length > 0 && (
                          <div className="client-card-gallery-col">
                            <ComponentGallery entries={entries} onOpen={setPhoto} />
                          </div>
                        )}

                        <div className="client-card-info-col">
                          {component.comentario && (
                            <div className="client-card-observation">
                              <h4>
                                <AlertCircle size={15} />
                                <span>Observación técnica</span>
                              </h4>
                              {renderBulletList(component.comentario)}
                            </div>
                          )}
                          {component.recomendacion && (
                            <div className="client-card-recommendation">
                              <h4>
                                <CheckCircle2 size={15} />
                                <span>Recomendación</span>
                              </h4>
                              {renderBulletList(component.recomendacion)}
                            </div>
                          )}
                          {!component.comentario && !component.recomendacion && (
                            <div className="client-card-empty-state">
                              <p>Sin observaciones registradas para este componente.</p>
                            </div>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </section>
              {report.conclusiones.some((line) => line.trim()) && (
                <section className="client-conclusions">
                  <h2>Conclusiones</h2>
                  <ul>
                    {report.conclusiones
                      .filter((line) => line.trim())
                      .map((line, i) => (
                        <li key={i}>{line}</li>
                      ))}
                  </ul>
                </section>
              )}
            </>
          )}

          {tab === 'informe' && (
            <section className="client-report-doc-view" aria-labelledby="client-doc-title">
              <div className="client-doc-toolbar">
                <div className="client-doc-info">
                  <h2 id="client-doc-title">Informe Técnico Oficial (PDF)</h2>
                  <span className="client-doc-meta">
                    OT {report.ot} · {report.documentCode} {report.pdf ? `· ${report.pdf}` : ''}
                  </span>
                </div>
                <div className="client-doc-actions">
                  {data.pdfUrl ? (
                    <>
                      <a
                        className="primary"
                        href={data.pdfUrl}
                        download={report.pdf || `${report.documentCode || 'informe'}.pdf`}
                        aria-label="Descargar archivo PDF oficial"
                      >
                        <Download size={16} /> Descargar PDF
                      </a>
                      <a
                        className="outline"
                        href={data.pdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Abrir informe PDF en pestaña completa"
                      >
                        <ExternalLink size={16} /> Pantalla completa
                      </a>
                    </>
                  ) : null}
                </div>
              </div>

              {data.pdfUrl ? (
                <div className="client-pdf-frame-wrapper">
                  <iframe
                    src={data.pdfUrl}
                    title={`Informe ${report.documentCode}`}
                    className="client-pdf-frame"
                  />
                </div>
              ) : (
                <div className="client-doc-empty">
                  <FileText size={48} style={{ color: '#007e91', marginBottom: '12px' }} />
                  <h3>Informe PDF aún no disponible</h3>
                  <p>
                    El documento PDF oficial de este informe se encuentra en proceso de edición y
                    validación técnica.
                  </p>
                  {data.preview && (
                    <p className="client-preview-hint">
                      (Modo vista previa: Recuerda subir el archivo PDF final desde la sección{' '}
                      <strong>Gestión documental</strong> del formulario para que esté disponible
                      aquí).
                    </p>
                  )}
                </div>
              )}
            </section>
          )}
        </main>
      )}

      {photo && (
        <ClientPhotoDetail detailKey={photo.id} photo={photo} onClose={() => setPhoto(null)} />
      )}

      <footer className="client-footer">
        HPI Manufacturing <span>Informe técnico de evaluación</span>
      </footer>
    </div>
  );
}
