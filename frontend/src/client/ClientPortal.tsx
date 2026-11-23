import { useCallback, useEffect, useMemo, useRef, useState, type ComponentProps } from 'react';
import type { Evaluation, PhotoItem } from '../types/hpi';
import { peruDateTime } from '../../../shared/calendar-date';
import { clientReportPhotos, selectClientPhotos, type ClientPhotoEntry } from '../../../shared/client-report-presentation';
import { ClientPhotoDetail } from './ClientPhotoDetail';
import type { PhotoDetailProps } from '../components/AssemblyViewerCore';
import { photoDisplayRotation, photoImageFrame } from '../../../shared/photo-presentation';
import { ClientDashboard } from './ClientDashboard';
import { deferredComponent, DeferredNotice } from '../components/DeferredFeature';
import { useTabMotion } from '../components/useReportMotion';
import { Download, ExternalLink, FileText, Box, Layers } from 'lucide-react';
import { CadModelViewer } from '../components/CadModelViewer';
import './client-portal.css';

const Assembly = deferredComponent<ComponentProps<typeof import('../components/AssemblyViewerCore').default>>(
  () => import('../components/AssemblyViewerCore'),
  (props, failed, retry) => (
    <div className={props.embedded ? 'client-inspection-loading' : undefined}>
      <DeferredNotice name="el visor 3D" failed={failed} retry={retry} onClose={props.embedded ? undefined : props.onClose} />
    </div>
  )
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

function ReportPhoto({
  entry,
  onOpen,
  cover = false,
}: {
  entry: ClientPhotoEntry<PhotoItem>;
  onOpen: (photo: PhotoItem) => void;
  cover?: boolean;
}) {
  const frame = photoImageFrame({ x: 0, y: 0, width: 420, height: 280 }, photoDisplayRotation(entry.photo));
  return (
    <button
      className={'client-evidence-photo' + (cover ? ' client-cover-photo' : '')}
      onClick={() => onOpen(entry.photo)}
      aria-label={'Ampliar fotografía de ' + entry.componentLabel}
    >
      <svg viewBox="0 0 420 280" role="img" aria-label={entry.photo.nombre}>
        <image
          href={entry.photo.dataUrl}
          x={frame.x}
          y={frame.y}
          width={frame.width}
          height={frame.height}
          preserveAspectRatio="xMidYMid meet"
          transform={`rotate(${frame.rotation} ${frame.cx} ${frame.cy})`}
        />
      </svg>
      <span>
        {entry.componentLabel}
        <span aria-hidden="true">↗</span>
      </span>
    </button>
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
  const [tab, setTab] = useState('inspeccion');
  const [open3d, setOpen3d] = useState(new URLSearchParams(location.search).get('modo') === '3d');
  const [viewer3dMode, setViewer3dMode] = useState<'cad' | 'workshop'>('cad');
  const [photo, setPhoto] = useState<PhotoItem | null>(null);
  const [inspectionFocus, setInspectionFocus] = useState({ componentId: '', pointId: '' });

  const rememberInspection = useCallback(
    (componentId: string, pointId: string) =>
      setInspectionFocus((old) =>
        old.componentId === componentId && old.pointId === pointId ? old : { componentId, pointId }
      ),
    []
  );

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
            })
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
            { signal: abort.signal, cache: 'no-store' }
          )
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

  const componentAssessments = useMemo(() => {
    const map: Record<string, 'good' | 'minor' | 'work' | 'pending'> = {};
    (report?.componentesEvaluados || []).forEach((c) => {
      const norm = c.tipo.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      let key = '';
      if (norm.includes('camisa') || norm.includes('cilindro') || norm.includes('tubo')) key = 'camisa';
      else if (norm.includes('vastago') || norm.includes('vástago')) key = 'vastago';
      else if (norm.includes('tapa posterior') || norm.includes('tapa fondo') || norm.includes('culata')) key = 'tapa_posterior';
      else if (norm.includes('tapa') || norm.includes('cabezal') || norm.includes('delantera')) key = 'tapa';
      else if (norm.includes('piston') || norm.includes('pistón') || norm.includes('embolo')) key = 'piston';
      else if (norm.includes('sobretapa') || norm.includes('sobre-tapa')) key = 'sobretapa';
      else if (norm.includes('intermedio')) key = 'intermedio';

      if (key) {
        map[key] = (c.workAssessment as any) || 'pending';
      }
    });
    return map;
  }, [report?.componentesEvaluados]);

  const renderDetail = (detail: PhotoDetailProps) => <ClientPhotoDetail key={detail.detailKey} {...detail} />;

  function openPhotos(componentId: string) {
    const entries = selectClientPhotos(photos, componentId);
    if (entries.length > 0) {
      setPhoto(entries[0].photo);
    }
  }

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
          <a className="client-back outline" href={'/cliente/panel/' + portalId + '/' + backQuery()}>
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
                <p className="client-date">Entregado el {peruDateTime(new Date(data.delivery.createdAt))}</p>
              )}
            </div>
          </section>

          <nav ref={tabRef} className="client-tabs" aria-label="Vista del informe">
            {[
              ['inspeccion', 'Inspección'],
              ['resumen', 'Resumen'],
              ['informe', 'Informe'],
            ].map(([id, label]) => (
              <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>
                {label}
              </button>
            ))}
          </nav>

          {tab === 'inspeccion' && (
            <div className="client-inspection-wrapper">
              {report.cadModel && (
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '14px',
                    padding: '8px 14px',
                    background: '#f8fafc',
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    flexWrap: 'wrap',
                    gap: '10px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>Modelo:</span>
                    <button
                      type="button"
                      className={viewer3dMode === 'cad' ? 'primary' : 'outline'}
                      style={{ fontSize: '12px', padding: '5px 12px', display: 'flex', alignItems: 'center', gap: '6px' }}
                      onClick={() => setViewer3dMode('cad')}
                    >
                      <Box size={14} /> Gemelo CAD (Inventor)
                    </button>
                    <button
                      type="button"
                      className={viewer3dMode === 'workshop' ? 'primary' : 'outline'}
                      style={{ fontSize: '12px', padding: '5px 12px', display: 'flex', alignItems: 'center', gap: '6px' }}
                      onClick={() => setViewer3dMode('workshop')}
                    >
                      <Layers size={14} /> Esquema de Taller
                    </button>
                  </div>

                  {viewer3dMode === 'cad' && report.cadModel.drawingCode && (
                    <div style={{ fontSize: '12px', color: '#64748b' }}>
                      Plano: <strong style={{ color: '#0f172a' }}>{report.cadModel.drawingCode}</strong>
                    </div>
                  )}
                </div>
              )}

              {report.cadModel && viewer3dMode === 'cad' ? (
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
                  {(report.cadModel.designer || report.cadModel.software || report.cadModel.notes) && (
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
                      {report.cadModel.software && (
                        <span>Software: <strong>{report.cadModel.software}</strong></span>
                      )}
                      {report.cadModel.designer && (
                        <span>Proyectista: <strong>{report.cadModel.designer}</strong></span>
                      )}
                      {report.cadModel.notes && (
                        <span>Observaciones: <em>{report.cadModel.notes}</em></span>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <Assembly
                  current={report}
                  assetBase={data!.assetBase}
                  embedded
                  presentation="client"
                  initialComponentId={inspectionFocus.componentId || undefined}
                  initialPointId={inspectionFocus.pointId || undefined}
                  onSelectionChange={rememberInspection}
                  onExpand={() => setOpen3d(true)}
                  onPhotos={openPhotos}
                  renderDetail={renderDetail}
                  onClose={() => setTab('resumen')}
                />
              )}
            </div>
          )}

          {tab === 'resumen' && (
            <>
              <section className="client-findings" aria-labelledby="client-findings-title">
                <div className="client-section-heading">
                  <h2 id="client-findings-title">Componentes evaluados</h2>
                  <span>
                    {report.componentesEvaluados.length}{' '}
                    {report.componentesEvaluados.length === 1 ? 'componente' : 'componentes'}
                  </span>
                </div>
                {report.componentesEvaluados.map((component, index) => {
                  const entries = selectClientPhotos(photos, component.id);
                  return (
                    <article key={component.id} className={'client-component' + (!entries.length ? ' without-photo' : '')}>
                      {entries.length > 0 && (
                        <div className="client-component-evidence">
                          <ReportPhoto entry={entries[0]} onOpen={setPhoto} />
                          {entries.length > 1 && (
                            <div className="client-photo-strip">
                              {entries.slice(1, 4).map((entry) => (
                                <ReportPhoto key={entry.key} entry={entry} onOpen={setPhoto} />
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                      <div className="client-component-copy">
                        <div className="client-component-title">
                          <span className="client-section-number">{String(index + 1).padStart(2, '0')}</span>
                          <h3>
                            {component.tipo}
                            {component.posicion ? ' · ' + component.posicion : ''}
                          </h3>
                        </div>
                        {component.comentario && (
                          <div className="client-observation">
                            <h4>Observación</h4>
                            <p>{component.comentario}</p>
                          </div>
                        )}
                        {component.recomendacion && (
                          <div className="client-recommendation">
                            <h4>Recomendación</h4>
                            <p>{component.recomendacion}</p>
                          </div>
                        )}
                        {entries.length > 0 && (
                          <button className="client-text-action" onClick={() => setPhoto(entries[0].photo)}>
                            Ver fotos de esta pieza ({entries.length}) <span aria-hidden="true">→</span>
                          </button>
                        )}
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
                    El documento PDF oficial de este informe se encuentra en proceso de edición y validación técnica.
                  </p>
                  {data.preview && (
                    <p className="client-preview-hint">
                      (Modo vista previa: Recuerda subir el archivo PDF final desde la sección <strong>5. Gestión documental</strong> del formulario para que esté disponible aquí).
                    </p>
                  )}
                </div>
              )}
            </section>
          )}
        </main>
      )}

      {open3d && report && (
        <Assembly
          current={report}
          assetBase={data!.assetBase}
          presentation="client"
          initialComponentId={inspectionFocus.componentId || undefined}
          initialPointId={inspectionFocus.pointId || undefined}
          onSelectionChange={rememberInspection}
          renderDetail={renderDetail}
          onClose={() => setOpen3d(false)}
        />
      )}

      {photo && <ClientPhotoDetail detailKey={photo.id} photo={photo} onClose={() => setPhoto(null)} />}

      <footer className="client-footer">
        HPI Manufacturing <span>Informe técnico de evaluación</span>
      </footer>
    </div>
  );
}
