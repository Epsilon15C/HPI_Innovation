import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { RotateCw } from 'lucide-react';
import type { PhotoItem } from '../types/hpi';
import {
  normalizeRotation,
  photoImageFrame,
  photoDisplayRotation,
} from '../../../shared/photo-presentation';
import { orientPhoto } from '../utils/photoOrientation';
import './photo-presentation.css';
import { DeferredPhotoInspection as PhotoInspection } from './DeferredPhotoInspection';
export function PhotoPresentation({
  photo,
  onChange,
}: {
  photo: PhotoItem;
  onChange: (value: Partial<PhotoItem>) => void;
}) {
  const [open, setOpen] = useState(false),
    [inspect, setInspect] = useState(false),
    [zoom, setZoom] = useState('100'),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const old = document.activeElement as HTMLElement | null,
      overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    close.current?.focus();
    const keyboard = (event: KeyboardEvent) => {
      if (document.querySelector('.modal-overlay[role=dialog]')) return;
      if (event.key === 'Escape') setOpen(false);
      if (event.key === 'Tab') {
        const items = Array.from(
          document.querySelectorAll<HTMLElement>('.photo-viewer button,.photo-viewer select'),
        ).filter((e) => !e.hasAttribute('disabled'));
        if (event.shiftKey && document.activeElement === items[0]) {
          event.preventDefault();
          items[items.length - 1]?.focus();
        } else if (!event.shiftKey && document.activeElement === items[items.length - 1]) {
          event.preventDefault();
          items[0]?.focus();
        }
      }
    };
    document.addEventListener('keydown', keyboard);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener('keydown', keyboard);
      old?.focus();
    };
  }, [open]);
  const picture = (width: number, height: number) => {
    const frame = photoImageFrame(
      { x: 3, y: 3, width: width - 6, height: height - 6 },
      photoDisplayRotation(photo),
    );
    return (
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={photo.nombre}>
        <image
          href={photo.dataUrl}
          x={frame.x}
          y={frame.y}
          width={frame.width}
          height={frame.height}
          preserveAspectRatio="xMidYMid meet"
          transform={`rotate(${frame.rotation} ${frame.cx} ${frame.cy})`}
        />
      </svg>
    );
  };
  const fit = async () => {
    setBusy(true);
    setError('');
    try {
      const adjusted = await orientPhoto(photo, true);
      onChange({
        naturalWidth: adjusted.naturalWidth,
        naturalHeight: adjusted.naturalHeight,
        rotation: adjusted.rotation,
        orientationMode: 'auto',
      });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <button
        type="button"
        className="photo-open"
        onClick={() => {
          setOpen(true);
          setZoom('100');
        }}
        aria-label={'Ampliar fotografía ' + photo.nombre}
      >
        {picture(250, 140)}
      </button>
      <span className="photo-caption" title={photo.nombre}>
        {photo.nombre}
      </span>
      <button
        type="button"
        className="photo-turn"
        onClick={() =>
          onChange({
            rotation: normalizeRotation(photoDisplayRotation(photo) + 90),
            orientationMode: 'manual',
          })
        }
        aria-label={'Girar 90° ' + photo.nombre}
        title="Girar 90°"
      >
        <RotateCw size={15} />
      </button>
      {open &&
        createPortal(
          <div className="photo-viewer-backdrop">
            <div
              className="photo-viewer"
              role="dialog"
              aria-modal="true"
              aria-label={'Fotografía ' + photo.nombre}
            >
              <header>
                <strong>{photo.nombre}</strong>
                <button ref={close} onClick={() => setOpen(false)}>
                  Cerrar fotografía
                </button>
              </header>
              <div className="photo-viewer-actions">
                <button onClick={() => setInspect(true)}>Ver detalle / realce</button>
                <button
                  onClick={() =>
                    onChange({
                      rotation: normalizeRotation(photoDisplayRotation(photo) + 90),
                      orientationMode: 'manual',
                    })
                  }
                >
                  Girar 90°
                </button>
                <button disabled={busy} onClick={fit}>
                  {busy ? 'Acomodando…' : 'Ajustar orientación'}
                </button>
                <button onClick={() => onChange({ rotation: 0, orientationMode: 'manual' })}>
                  Orientación original
                </button>
                <label>
                  Zoom{' '}
                  <select
                    aria-label="Zoom de fotografía"
                    value={zoom}
                    onChange={(e) => setZoom(e.target.value)}
                  >
                    {['100', '150', '200', '300'].map((value) => (
                      <option key={value} value={value}>
                        {value}%
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              {error && <p role="alert">{error}</p>}
              <div className="photo-viewer-body">
                <div style={{ width: zoom + '%', height: zoom + '%' }}>{picture(900, 600)}</div>
              </div>
            </div>
          </div>,
          document.body,
        )}
      {inspect && <PhotoInspection photo={photo} onClose={() => setInspect(false)} />}
    </>
  );
}
