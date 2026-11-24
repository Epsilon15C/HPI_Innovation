import { useEffect, useRef, useState } from 'react';
import type { Content, Report } from './types';
import { movePhoto, appendPhotoObservation } from '../../../shared/photo-editing';
export function ImageEditor({
  imageId,
  report,
  active,
  onChange,
  onClose,
}: {
  imageId: string;
  report: Report;
  active: number;
  onChange: (fn: (c: Content) => void) => void;
  onClose: () => void;
}) {
  const owner = report.content.components.find((c) =>
    c.photos.some((p) => p.evidenceId === imageId),
  );
  const [target, setTarget] = useState(owner?.id || report.content.components[active]?.id || '');
  const input = useRef<HTMLTextAreaElement>(null),
    dialog = useRef<HTMLDivElement>(null);
  const evidence = report.evidence.find((e) => e.id === imageId),
    photo = report.content.components
      .flatMap((c) => c.photos)
      .find((p) => p.evidenceId === imageId);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    input.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab' && dialog.current) {
        const nodes = Array.from(
          dialog.current.querySelectorAll<HTMLElement>('button,input,select,textarea,a[href]'),
        ).filter((n) => !n.hasAttribute('disabled'));
        const first = nodes[0],
          last = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener('keydown', key);
    const old = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', key);
      document.body.style.overflow = old;
      previous?.focus();
    };
  }, []);
  const update = (
    componentId: string,
    caption = photo?.caption || '',
    page = photo?.page || evidence?.page || 1,
  ) => {
    if (!Number.isInteger(page) || page < 1 || page > 1000) return;
    onChange((c) => {
      c.components = movePhoto(c, imageId, componentId, caption, page).components;
    });
  };
  const addObservation = () =>
    onChange((c) => {
      c.components = appendPhotoObservation(c, imageId).components;
    });
  return (
    <div className="modal-backdrop">
      <div
        ref={dialog}
        className="image-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="image-dialog-title"
      >
        <div className="dialog-head">
          <div>
            <p className="eyebrow">EDICIÓN MANUAL DE EVIDENCIA</p>
            <h2 id="image-dialog-title">Ver la imagen. Escribir el detalle.</h2>
          </div>
          <button onClick={onClose} aria-label="Cerrar editor de imagen">
            ×
          </button>
        </div>
        <div className="dialog-body">
          <div className="dialog-image">
            <img src={'/api/local/evidence/' + imageId} alt="Evidencia ampliada" />
            <a href={'/api/local/evidence/' + imageId} target="_blank">
              Abrir imagen a tamaño original ↗
            </a>
            <small>Fuente p. {evidence?.page ?? 'carga manual'} · Clasificación pendiente</small>
          </div>
          <div className="dialog-form">
            <label>
              Asignar al componente
              <select
                value={target}
                onChange={(e) => {
                  setTarget(e.target.value);
                  update(e.target.value);
                }}
              >
                {report.content.components.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Comentario de esta imagen
              <textarea
                ref={input}
                rows={7}
                value={photo?.caption || ''}
                placeholder="Describe lo que observas. Conserva condiciones y dudas."
                onChange={(e) => update(target, e.target.value)}
              />
            </label>
            <label>
              Grupo de página
              <input
                type="number"
                min={1}
                max={1000}
                value={photo?.page || evidence?.page || 1}
                onChange={(e) => update(target, photo?.caption || '', Number(e.target.value))}
              />
            </label>
            <button onClick={addObservation} disabled={!photo?.caption.trim()}>
              Añadir texto a observación del componente
            </button>
            <p className="muted">
              El comentario aparece en la vista previa. Modo autónomo local; sin detección externa
              ni LLMs. Cierra y guarda para confirmar la edición en la base.
            </p>
            <button className="primary" onClick={onClose}>
              Listo · volver al informe
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
