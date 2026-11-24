import type { Content, Measurement } from './types';
import { useEffect, useRef } from 'react';
function ReadingChart({ measurements }: { measurements: Measurement[] }) {
  const recorded = measurements.filter((m) => m.value !== null && m.value !== ''),
    units = new Set(recorded.map((m) => m.unit));
  const data = recorded.filter((m) => Number.isFinite(Number(m.value)) && Number(m.value) >= 0);
  if (!data.length || units.size !== 1 || !recorded[0]?.unit) return null;
  const max = Math.max(1, ...data.map((m) => Number(m.value)));
  return (
    <div className="reading-chart">
      <h4>Lecturas · {recorded[0].unit}</h4>
      {data.map((m, i) => (
        <div key={i}>
          <small>
            {m.label}: {m.value} {m.unit}
          </small>
          <div
            className="reading-bar"
            style={{ width: Math.max(0, (Number(m.value) / max) * 100) + '%' }}
          />
        </div>
      ))}
      <small>Escala desde cero. Sin dictamen de conformidad.</small>
    </div>
  );
}
export function LivePreview({
  content,
  dirty,
  revision,
  open,
  activeImage,
  onClose,
  onImage,
  onComponent,
}: {
  content: Content;
  dirty: boolean;
  revision: number;
  open: boolean;
  activeImage: string | null;
  onClose: () => void;
  onImage: (id: string) => void;
  onComponent: (index: number) => void;
}) {
  const root = useRef<HTMLDivElement>(null),
    exists = content.components.some((c) => c.photos.some((p) => p.evidenceId === activeImage));
  useEffect(() => {
    if (activeImage && exists)
      root.current
        ?.querySelector(`[data-evidence="${activeImage}"]`)
        ?.scrollIntoView({ block: 'center' });
  }, [activeImage, exists]);
  return (
    <aside
      className={'preview-pane' + (open ? ' preview-open' : '')}
      aria-label="Vista previa del informe"
    >
      <div className="preview-top">
        <div>
          <strong>Vista previa</strong>
          <small>
            {dirty ? '● Cambios sin guardar' : 'Revisión guardada ' + revision} · Pendiente de
            aprobación
          </small>
        </div>
        <button onClick={onClose} className="preview-close" aria-label="Cerrar vista previa">
          ×
        </button>
      </div>
      <div className="preview-scroll" ref={root}>
        <div className="paper cover">
          <img src="/brand/hpi-logo.png" alt="Logo HPI en informe" />
          <p className="eyebrow">BORRADOR DE {content.reportType.toUpperCase()}</p>
          <h2>{content.title}</h2>
          <div className="cover-meta">
            <b>OT {content.header.ot || 'Sin registro'}</b>
            <p>{content.header.cliente || 'Cliente sin registrar'}</p>
            <p>{content.header.component_description || 'Componente por revisar'}</p>
            <p>{content.header.component_model || ''}</p>
          </div>
          <div className="notice">Pendiente de aprobación</div>
        </div>
        {content.components.map((c, index) => (
          <div className="paper" key={c.id}>
            <button
              className="edit-section"
              onClick={() => onComponent(index)}
              title="Ir a este componente"
            >
              Editar componente ↗
            </button>
            <h3>{c.name || 'Componente'}</h3>
            {[
              ['Observación', c.observation],
              ['Recomendación', c.recommendation],
              ['Trabajo propuesto', c.plannedWork],
              ['Trabajo realizado declarado', c.completedWork],
            ].map(([l, v]) => (
              <div key={l}>
                <h4>{l}</h4>
                <p className={!v ? 'empty' : ''}>{v || 'Sin registro'}</p>
              </div>
            ))}
            {c.measurements.length > 0 && (
              <table className="mini-table">
                <thead>
                  <tr>
                    <th>Medición</th>
                    <th>Lectura</th>
                    <th>Unidad</th>
                  </tr>
                </thead>
                <tbody>
                  {c.measurements.map((m, i) => (
                    <tr key={i}>
                      <td>{m.label || 'Por registrar'}</td>
                      <td>{m.value ?? '—'}</td>
                      <td>{m.unit || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {content.chart === 'lecturas' && <ReadingChart measurements={c.measurements} />}{' '}
            {c.photos
              .slice()
              .sort((a, b) => a.page - b.page)
              .map((p) => (
                <figure key={p.evidenceId} data-evidence={p.evidenceId}>
                  <button
                    className="preview-image"
                    onClick={() => onImage(p.evidenceId)}
                    title="Abrir imagen y escribir comentario"
                  >
                    <img
                      loading="lazy"
                      src={'/api/local/evidence/' + p.evidenceId}
                      alt={p.caption || 'Imagen sin comentar'}
                    />
                    <span>Editar imagen y texto ↗</span>
                  </button>
                  <figcaption>
                    {p.caption || 'Pulsa la imagen para escribir su comentario.'}
                    <small>Grupo de página {p.page}</small>
                  </figcaption>
                </figure>
              ))}
          </div>
        ))}
        <div className="paper">
          <h3>Conclusiones</h3>
          <p className={!content.conclusions ? 'empty' : ''}>
            {content.conclusions || 'Sin registro'}
          </p>
          <h3>Notas</h3>
          <p>{content.notes || 'Sin registro'}</p>
          <small>
            Vista orientativa. El HTML exportado incluye el texto fuente completo. La paginación
            impresa puede variar.
          </small>
        </div>
      </div>
    </aside>
  );
}
