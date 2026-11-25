import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import type { PhotoItem } from '../types/hpi';
import { DialogFrame } from './DialogFrame';
import { photoDisplayRotation } from '../../../shared/photo-presentation';
import {
  PHOTO_INSPECTION_TOOLS,
  inspectionDimensions,
  clonePhotoRecipe,
  type EdgeStyle,
  type PhotoPixels,
  type PhotoRecipe,
  type PhotoToolId,
} from '../../../shared/photo-inspection';
import './photo-inspection.css';
import {
  filterSettingsKey,
  trySuggestedFilters,
  undoSuggestedFilters,
  type FilterUndo,
  type PhotoSuggestion,
  type SuggestionPool,
} from '../../../shared/photo-suggestions';
import { loadPhotoSuggestionPool } from '../services/photoSuggestions';

type Result = PhotoPixels & { recipe: PhotoRecipe };
type Point = { x: number; y: number };
const defaultEdgeStyle: EdgeStyle = {
  mode: 'isolated',
  color: '#00d9ff',
  background: '#101820',
  threshold: 0.2,
};
export function PhotoInspection({
  photo,
  onClose,
  initialRecipe,
  onRemember,
}: {
  photo: PhotoItem;
  onClose: () => void;
  initialRecipe?: PhotoRecipe;
  onRemember?: (recipe: PhotoRecipe) => void;
}) {
  const seed = useRef(initialRecipe ? clonePhotoRecipe(initialRecipe) : undefined).current;
  const original = useRef<HTMLCanvasElement>(null),
    enhanced = useRef<HTMLCanvasElement>(null),
    sequence = useRef(0),
    mounted = useRef(true),
    downloads = useRef(new Set<string>());
  const [source, setSource] = useState<PhotoPixels | null>(null),
    [result, setResult] = useState<Result | null>(null),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(true);
  const [steps, setSteps] = useState<PhotoRecipe['steps']>(
      () => seed?.steps || [{ tool: 'local-contrast', amount: 0.4, radius: 12 }],
    ),
    [roi, setRoi] = useState<PhotoRecipe['roi']>(() => seed?.roi),
    [edgeStyle, setEdgeStyle] = useState<EdgeStyle | undefined>(() => seed?.edgeStyle),
    [changed, setChanged] = useState(false),
    [start, setStart] = useState<Point | null>(null),
    [zoom, setZoom] = useState(100);
  const rotation = seed?.source?.rotation ?? photoDisplayRotation(photo);
  const [suggestionPool, setSuggestionPool] = useState<SuggestionPool | null>(null),
    [suggestions, setSuggestions] = useState<PhotoSuggestion[]>([]),
    [poolError, setPoolError] = useState(''),
    [suggesting, setSuggesting] = useState(true),
    [reloadPool, setReloadPool] = useState(0),
    [filterUndo, setFilterUndo] = useState<FilterUndo | null>(null);
  const recipe = useMemo<PhotoRecipe>(
    () => ({
      version: 1,
      source: { id: photo.id, name: photo.nombre, rotation },
      ...(roi ? { roi } : {}),
      steps,
      ...(edgeStyle ? { edgeStyle } : {}),
    }),
    [photo.id, photo.nombre, rotation, roi, steps, edgeStyle],
  );
  const close = () => {
    try {
      if (onRemember && changed && source) onRemember(clonePhotoRecipe(recipe));
      onClose();
    } catch (error) {
      setError((error as Error).message);
    }
  };
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      for (const url of downloads.current) URL.revokeObjectURL(url);
      downloads.current.clear();
    };
  }, []);
  useEffect(() => {
    const abort = new AbortController();
    setPoolError('');
    setSuggesting(true);
    loadPhotoSuggestionPool(abort.signal, reloadPool > 0)
      .then((value) => {
        if (!abort.signal.aborted) setSuggestionPool(value);
      })
      .catch(() => {
        if (!abort.signal.aborted) {
          setPoolError('Sugerencias no disponibles.');
          setSuggesting(false);
        }
      });
    return () => abort.abort();
  }, [reloadPool]);
  useEffect(() => {
    setSuggestions([]);
    if (!source || !suggestionPool) return;
    let active = true,
      worker: Worker | undefined;
    setSuggesting(true);
    const timer = window.setTimeout(() => {
      try {
        worker = new Worker(new URL('../workers/photo-suggestions.worker.ts', import.meta.url), {
          type: 'module',
        });
        worker.onmessage = ({
          data,
        }: {
          data: { suggestions?: PhotoSuggestion[]; error?: string };
        }) => {
          if (!active) return;
          if (data.error) setPoolError('Sugerencias no disponibles.');
          else {
            setPoolError('');
            setSuggestions(data.suggestions || []);
          }
          setSuggesting(false);
          worker?.terminate();
        };
        worker.onerror = () => {
          if (active) {
            setPoolError('Sugerencias no disponibles.');
            setSuggesting(false);
          }
          worker?.terminate();
        };
        const copy = new Uint8ClampedArray(source.data);
        worker.postMessage(
          {
            id: 1,
            source: { width: source.width, height: source.height, data: copy },
            roi,
            pool: suggestionPool,
          },
          [copy.buffer],
        );
      } catch {
        if (active) {
          setPoolError('Sugerencias no disponibles.');
          setSuggesting(false);
        }
      }
    }, 120);
    return () => {
      active = false;
      window.clearTimeout(timer);
      worker?.terminate();
    };
  }, [source, roi, suggestionPool]);
  useEffect(() => {
    let cancelled = false;
    const image = new Image();
    image.decoding = 'async';
    setSource(null);
    setResult(null);
    setError('');
    setBusy(true);
    setStart(null);
    if (original.current) {
      original.current.width = 0;
      original.current.height = 0;
    }
    const fail = () => {
      if (!cancelled) {
        setError('No se pudo abrir esta fotografía.');
        setBusy(false);
      }
    };
    const timeout = window.setTimeout(fail, 15000);
    image.onload = () => {
      window.clearTimeout(timeout);
      if (cancelled) return;
      try {
        if (image.naturalWidth * image.naturalHeight > 100_000_000)
          throw new Error('Imagen demasiado grande');
        const turned = rotation % 180 !== 0,
          size = inspectionDimensions(
            turned ? image.naturalHeight : image.naturalWidth,
            turned ? image.naturalWidth : image.naturalHeight,
          );
        const canvas = original.current;
        if (!canvas) return;
        canvas.width = size.width;
        canvas.height = size.height;
        const context = canvas.getContext('2d', { willReadFrequently: true });
        if (!context) throw new Error('Canvas no disponible');
        context.translate(size.width / 2, size.height / 2);
        context.rotate((rotation * Math.PI) / 180);
        context.drawImage(
          image,
          -(turned ? size.height : size.width) / 2,
          -(turned ? size.width : size.height) / 2,
          turned ? size.height : size.width,
          turned ? size.width : size.height,
        );
        context.setTransform(1, 0, 0, 1, 0, 0);
        const pixels = context.getImageData(0, 0, size.width, size.height);
        setSource({ ...size, data: pixels.data });
      } catch {
        fail();
      }
    };
    image.onerror = fail;
    try {
      const url = new URL(photo.dataUrl, window.location.href);
      if (!['data:', 'blob:'].includes(url.protocol) && url.origin !== window.location.origin)
        throw new Error('Fuente externa');
      image.src = url.href;
    } catch {
      window.clearTimeout(timeout);
      fail();
    }
    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
      image.onload = null;
      image.onerror = null;
      image.src = '';
    };
  }, [photo.dataUrl, rotation]);
  useEffect(() => {
    const id = ++sequence.current;
    let worker: Worker | undefined;
    setResult(null);
    if (!source) return;
    setBusy(true);
    setError('');
    const timer = window.setTimeout(() => {
      try {
        worker = new Worker(new URL('../workers/photo-inspection.worker.ts', import.meta.url), {
          type: 'module',
        });
        worker.onmessage = ({
          data,
        }: {
          data: { id: number; result?: Result; error?: string };
        }) => {
          if (sequence.current !== id || !mounted.current) return;
          if (data.id !== id) return;
          if (data.error || !data.result) {
            setError(data.error || 'No se pudo aplicar el realce.');
            setBusy(false);
            worker?.terminate();
            return;
          }
          const canvas = enhanced.current,
            output = data.result;
          if (canvas) {
            canvas.width = output.width;
            canvas.height = output.height;
            canvas
              .getContext('2d')
              ?.putImageData(
                new ImageData(new Uint8ClampedArray(output.data), output.width, output.height),
                0,
                0,
              );
          }
          setResult(output);
          setBusy(false);
          worker?.terminate();
        };
        worker.onerror = () => {
          if (sequence.current === id && mounted.current) {
            setError('No se pudo procesar la fotografía. Prueba restablecer.');
            setBusy(false);
          }
          worker?.terminate();
        };
        const copy = new Uint8ClampedArray(source.data);
        worker.postMessage(
          { id, source: { width: source.width, height: source.height, data: copy }, recipe },
          [copy.buffer],
        );
      } catch {
        if (sequence.current === id) {
          setError('Este navegador no pudo abrir el procesador de fotografías.');
          setBusy(false);
        }
      }
    }, 120);
    return () => {
      sequence.current++;
      window.clearTimeout(timer);
      worker?.terminate();
    };
  }, [source, recipe]);
  function toggle(tool: PhotoToolId) {
    setChanged(true);
    const active = steps.some((step) => step.tool === tool);
    if (['local-contrast', 'dark-marks', 'scratches'].includes(tool)) {
      if (active) {
        setSteps((current) => current.filter((step) => step.tool !== tool));
        return;
      }
      setSteps([
        {
          tool,
          amount: PHOTO_INSPECTION_TOOLS.find((item) => item.id === tool)!.initial,
          radius: tool === 'local-contrast' ? 12 : tool === 'scratches' ? 3 : 5,
          ...(tool === 'local-contrast'
            ? {}
            : { minArea: 12, ...(tool === 'scratches' ? { direction: 'both' as const } : {}) }),
        },
      ]);
      if (tool !== 'local-contrast')
        setEdgeStyle((style) => ({
          ...defaultEdgeStyle,
          ...style,
          mode: 'outline',
          threshold: 0.15,
        }));
      return;
    }
    if (tool === 'edges' && !active && !edgeStyle) setEdgeStyle({ ...defaultEdgeStyle });
    setSteps((current) =>
      active
        ? current.filter((step) => step.tool !== tool)
        : [
            ...current.filter(
              (step) => tool !== 'edges' || !['dark-marks', 'scratches'].includes(step.tool),
            ),
            { tool, amount: PHOTO_INSPECTION_TOOLS.find((item) => item.id === tool)!.initial },
          ],
    );
  }
  function changeLocalized(patch: {
    radius?: number;
    minArea?: number;
    direction?: 'horizontal' | 'vertical' | 'both';
  }) {
    setChanged(true);
    setSteps((current) =>
      current.map((step) =>
        ['local-contrast', 'dark-marks', 'scratches'].includes(step.tool)
          ? { ...step, ...patch }
          : step,
      ),
    );
  }
  function changeEdgeStyle(patch: Partial<EdgeStyle>) {
    setChanged(true);
    setEdgeStyle((style) => ({ ...defaultEdgeStyle, ...style, ...patch }));
  }
  function point(event: PointerEvent<HTMLDivElement>): Point {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)),
    };
  }
  function drag(event: PointerEvent<HTMLDivElement>) {
    if (!start) return;
    const end = point(event),
      width = Math.abs(end.x - start.x),
      height = Math.abs(end.y - start.y);
    if (width > 0.005 && height > 0.005) {
      setChanged(true);
      setRoi({ x: Math.min(start.x, end.x), y: Math.min(start.y, end.y), width, height });
    }
  }
  function download(blob: Blob, extension: string) {
    if (!mounted.current) return;
    const url = URL.createObjectURL(blob);
    downloads.current.add(url);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${photo.nombre.replace(/\.[^.]+$/, '').replace(/[^\p{L}\p{N}_ -]/gu, '_') || 'fotografia'}-realce.${extension}`;
    link.click();
    window.setTimeout(() => {
      URL.revokeObjectURL(url);
      downloads.current.delete(url);
    }, 1000);
  }
  function trySuggestion(suggestion: PhotoSuggestion) {
    const trial = trySuggestedFilters(recipe, suggestion);
    setSteps(trial.recipe.steps);
    setEdgeStyle(trial.recipe.edgeStyle);
    setFilterUndo(trial.undo);
    setChanged(true);
  }
  function undoSuggestion() {
    if (!filterUndo) return;
    const previous = undoSuggestedFilters(recipe, filterUndo);
    if (previous) {
      setSteps(previous.steps);
      setEdgeStyle(previous.edgeStyle);
      setChanged(true);
    }
    setFilterUndo(null);
  }
  return (
    <DialogFrame label="Comparar fotografía" onClose={close}>
      <section className="photo-inspection">
        <header>
          <strong>{photo.nombre}</strong>
          <button type="button" onClick={close} aria-label="Cerrar comparación">
            Cerrar
          </button>
        </header>
        <div className="photo-inspection-suggestions" aria-label="Filtros sugeridos">
          <strong>Sugeridos</strong>
          {suggestions.map((item) => (
            <button
              type="button"
              key={item.reference.id}
              disabled={!source}
              aria-pressed={filterSettingsKey(recipe) === filterSettingsKey(item.recipe)}
              title={`${item.reference.id} · OT ${item.reference.ot} · p. ${item.reference.page}${item.reference.utility === 'contraste_limitado' ? ' · Realce limitado' : ''}`}
              onClick={() => trySuggestion(item)}
            >
              {item.label}
            </button>
          ))}
          {filterUndo && filterUndo.appliedKey === filterSettingsKey(recipe) && (
            <button type="button" onClick={undoSuggestion}>
              Deshacer filtro
            </button>
          )}
          {suggesting && !poolError && <span role="status">Buscando recetas…</span>}
          {poolError && (
            <span>
              {poolError}{' '}
              <button type="button" onClick={() => setReloadPool((n) => n + 1)}>
                Reintentar sugerencias
              </button>
            </span>
          )}
          {!suggesting && !poolError && !suggestions.length && (
            <span>Usa las herramientas para esta foto.</span>
          )}
        </div>
        {suggestions.length > 0 && (
          <details className="photo-inspection-references">
            <summary>Casos de referencia</summary>
            {suggestions.map((item) => (
              <p key={item.reference.id}>
                {item.label}: {item.reference.id} · OT {item.reference.ot} · p.{' '}
                {item.reference.page}
                {item.reference.utility === 'contraste_limitado' ? ' · Realce limitado' : ''}
              </p>
            ))}
          </details>
        )}
        <details className="photo-inspection-manual">
          <summary>Herramientas</summary>
          <div className="photo-inspection-tools" aria-label="Herramientas de realce">
            {PHOTO_INSPECTION_TOOLS.map((tool) => {
              const active = steps.find((step) => step.tool === tool.id);
              return (
                <div className="photo-inspection-tool" key={tool.id}>
                  <button type="button" aria-pressed={!!active} onClick={() => toggle(tool.id)}>
                    {tool.label}
                  </button>
                  {active && (
                    <input
                      aria-label={`Intensidad de ${tool.label.toLowerCase()}`}
                      type="range"
                      min={tool.min}
                      max={tool.max}
                      step="0.05"
                      value={active.amount}
                      onChange={(event) => {
                        setChanged(true);
                        setSteps((current) =>
                          current.map((step) =>
                            step.tool === tool.id
                              ? { ...step, amount: Number(event.target.value) }
                              : step,
                          ),
                        );
                      }}
                    />
                  )}
                </div>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setChanged(true);
                setSteps([]);
                setRoi(undefined);
                setEdgeStyle(undefined);
                setZoom(100);
              }}
            >
              Restablecer
            </button>
            <label>
              Zoom{' '}
              <select value={zoom} onChange={(event) => setZoom(Number(event.target.value))}>
                {[100, 150, 200, 300].map((value) => (
                  <option key={value} value={value}>
                    {value}%
                  </option>
                ))}
              </select>
            </label>
          </div>
          {steps.some((step) => ['edges', 'dark-marks', 'scratches'].includes(step.tool)) && (
            <div className="photo-inspection-edge-controls">
              <label>
                Vista del resaltado
                <select
                  aria-label="Vista del resaltado"
                  value={edgeStyle?.mode || 'legacy'}
                  onChange={(event) => {
                    setChanged(true);
                    setEdgeStyle(
                      event.target.value === 'legacy'
                        ? undefined
                        : {
                            ...(edgeStyle || defaultEdgeStyle),
                            mode: event.target.value as EdgeStyle['mode'],
                          },
                    );
                  }}
                >
                  <option value="overlay">Sobre la foto</option>
                  <option value="outline">Contorno</option>
                  <option value="isolated">Fondo uniforme</option>
                  <option value="legacy">Grises</option>
                </select>
              </label>
              {edgeStyle && (
                <>
                  <label>
                    Color del resaltado
                    <input
                      type="color"
                      aria-label="Color del resaltado"
                      value={edgeStyle.color}
                      onInput={(event) => changeEdgeStyle({ color: event.currentTarget.value })}
                      onChange={(event) => changeEdgeStyle({ color: event.target.value })}
                    />
                    <span className="photo-inspection-swatches">
                      {[
                        { color: '#00d9ff', name: 'cian' },
                        { color: '#ffcc00', name: 'amarillo' },
                        { color: '#ff5c70', name: 'rojo' },
                      ].map((item) => (
                        <button
                          type="button"
                          key={item.color}
                          aria-label={'Resaltado ' + item.name}
                          aria-pressed={edgeStyle.color.toLowerCase() === item.color}
                          style={{ backgroundColor: item.color }}
                          onClick={() => changeEdgeStyle({ color: item.color })}
                        />
                      ))}
                    </span>
                  </label>
                  {edgeStyle.mode === 'isolated' && (
                    <label>
                      Fondo
                      <input
                        type="color"
                        aria-label="Fondo del resaltado"
                        value={edgeStyle.background}
                        onInput={(event) =>
                          changeEdgeStyle({ background: event.currentTarget.value })
                        }
                        onChange={(event) => changeEdgeStyle({ background: event.target.value })}
                      />
                      <span className="photo-inspection-swatches">
                        {[
                          { color: '#101820', name: 'oscuro' },
                          { color: '#ffffff', name: 'claro' },
                        ].map((item) => (
                          <button
                            type="button"
                            key={item.color}
                            aria-label={'Fondo ' + item.name}
                            aria-pressed={edgeStyle.background.toLowerCase() === item.color}
                            style={{ backgroundColor: item.color }}
                            onClick={() => changeEdgeStyle({ background: item.color })}
                          />
                        ))}
                      </span>
                    </label>
                  )}
                  <label>
                    Umbral {Math.round(edgeStyle.threshold * 100)} %
                    <input
                      type="range"
                      aria-label="Umbral del resaltado"
                      min={0}
                      max={0.95}
                      step={0.05}
                      value={edgeStyle.threshold}
                      onChange={(event) =>
                        changeEdgeStyle({ threshold: Number(event.target.value) })
                      }
                    />
                  </label>
                </>
              )}
            </div>
          )}
          {steps
            .filter((step) => ['local-contrast', 'dark-marks', 'scratches'].includes(step.tool))
            .map((step) => (
              <div key={step.tool} className="photo-inspection-local-controls">
                <label>
                  Escala{' '}
                  <input
                    type="range"
                    aria-label="Escala del detalle"
                    min={1}
                    max={step.tool === 'local-contrast' ? 32 : 12}
                    step={1}
                    value={step.radius ?? 5}
                    onChange={(event) => changeLocalized({ radius: Number(event.target.value) })}
                  />
                </label>
                {step.tool === 'scratches' && (
                  <label>
                    Dirección
                    <select
                      aria-label="Dirección de rayas"
                      value={step.direction || 'both'}
                      onChange={(event) =>
                        changeLocalized({
                          direction: event.target.value as 'horizontal' | 'vertical' | 'both',
                        })
                      }
                    >
                      <option value="both">Ambas</option>
                      <option value="horizontal">Horizontal</option>
                      <option value="vertical">Vertical</option>
                    </select>
                  </label>
                )}
                {step.tool !== 'local-contrast' && (
                  <label>
                    Limpiar ruido
                    <input
                      type="range"
                      aria-label="Tamaño mínimo de marcas"
                      min={1}
                      max={100}
                      step={1}
                      value={step.minArea ?? 12}
                      onChange={(event) => changeLocalized({ minArea: Number(event.target.value) })}
                    />
                  </label>
                )}
              </div>
            ))}
        </details>
        <div className="photo-inspection-comparison">
          <figure>
            <figcaption>
              Original{' '}
              <button
                type="button"
                disabled={!roi}
                onClick={() => {
                  setChanged(true);
                  setRoi(undefined);
                }}
              >
                Imagen completa
              </button>
            </figcaption>
            <div className="photo-inspection-scroll">
              <div
                className="photo-inspection-source"
                style={{ width: `${zoom}%` }}
                onPointerDown={(event) => {
                  if (!source) return;
                  event.currentTarget.setPointerCapture(event.pointerId);
                  setStart(point(event));
                }}
                onPointerMove={drag}
                onPointerUp={(event) => {
                  drag(event);
                  setStart(null);
                }}
                onPointerCancel={() => setStart(null)}
              >
                <canvas
                  ref={original}
                  aria-label="Fotografía original. Arrastra para seleccionar una zona."
                />
                {roi && (
                  <span
                    className="photo-inspection-roi"
                    style={{
                      left: `${roi.x * 100}%`,
                      top: `${roi.y * 100}%`,
                      width: `${roi.width * 100}%`,
                      height: `${roi.height * 100}%`,
                    }}
                  />
                )}
              </div>
            </div>
            <details>
              <summary>Seleccionar zona</summary>
              <div className="photo-inspection-coordinates">
                {(['x', 'y', 'width', 'height'] as const).map((key, index) => (
                  <label key={key}>
                    {['Izquierda', 'Arriba', 'Ancho', 'Alto'][index]} %
                    <input
                      type="number"
                      min={key === 'width' || key === 'height' ? 1 : 0}
                      max="100"
                      step="1"
                      value={Math.round((roi || { x: 0, y: 0, width: 1, height: 1 })[key] * 100)}
                      onChange={(event) => {
                        const current = roi || { x: 0, y: 0, width: 1, height: 1 },
                          next = { ...current, [key]: Number(event.target.value) / 100 };
                        if (
                          next.width > 0 &&
                          next.height > 0 &&
                          next.x >= 0 &&
                          next.y >= 0 &&
                          next.x + next.width <= 1 &&
                          next.y + next.height <= 1
                        ) {
                          setChanged(true);
                          setRoi(next);
                        }
                      }}
                    />
                  </label>
                ))}
              </div>
            </details>
          </figure>
          <figure>
            <figcaption>
              Detalle de la zona{' '}
              {result && (
                <span>
                  {result.width} × {result.height} px
                </span>
              )}
            </figcaption>
            <div className="photo-inspection-scroll">
              <canvas
                ref={enhanced}
                style={{ width: `${zoom}%`, visibility: result ? 'visible' : 'hidden' }}
                aria-label="Resultado del realce local"
              />
            </div>
          </figure>
        </div>
        <footer>
          <span role="status">
            {error ||
              (busy
                ? 'Procesando…'
                : onRemember
                  ? 'La vista se conserva en el punto al cerrar.'
                  : 'Arrastra sobre la original para enfocar una zona. Realce visual, sin diagnóstico.')}
          </span>
          <div>
            <button
              type="button"
              disabled={!result || busy}
              onClick={() =>
                enhanced.current?.toBlob((blob) => {
                  if (blob) download(blob, 'png');
                  else setError('No se pudo descargar el PNG.');
                }, 'image/png')
              }
            >
              Descargar PNG
            </button>
            <button
              type="button"
              disabled={!result || busy}
              onClick={() => {
                if (result)
                  download(
                    new Blob(
                      [
                        JSON.stringify(
                          {
                            ...result.recipe,
                            analysis: { width: source?.width, height: source?.height },
                            output: { width: result.width, height: result.height },
                          },
                          null,
                          2,
                        ),
                      ],
                      { type: 'application/json' },
                    ),
                    'json',
                  );
              }}
            >
              Receta JSON
            </button>
          </div>
        </footer>
      </section>
    </DialogFrame>
  );
}
