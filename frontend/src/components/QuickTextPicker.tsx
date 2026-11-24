import { useEffect, useRef, useState } from 'react';
import { appendQuickText, appendQuickList } from '../../../shared/quick-text';
import './quick-text.css';
export type FrequentText = {
  id: string;
  kind: string;
  text: string;
  occurrences: number;
  sources: { chunkId: string; sourceId: string; page: number }[];
};
export function useFrequentTexts() {
  const [entries, setEntries] = useState<FrequentText[]>([]),
    [error, setError] = useState('');
  useEffect(() => {
    const abort = new AbortController();
    fetch('/api/local/text-library', { signal: abort.signal })
      .then(async (r) => {
        if (!r.ok) throw new Error('Textos no disponibles. Puedes escribir.');
        return r.json();
      })
      .then(setEntries)
      .catch((e) => {
        if (e.name !== 'AbortError') setError(e.message);
      });
    return () => abort.abort();
  }, []);
  return { entries, error };
}
export function QuickTextPicker({
  kind,
  value,
  onChange,
  library,
  label,
  beside = false,
}: {
  kind: string;
  value: string | string[];
  onChange: (value: any) => void;
  library: ReturnType<typeof useFrequentTexts>;
  label: string;
  beside?: boolean;
}) {
  const [open, setOpen] = useState(false),
    [search, setSearch] = useState(''),
    [undo, setUndo] = useState<{ before: string | string[]; after: string | string[] } | null>(
      null,
    );
  const root = useRef<HTMLDivElement>(null),
    button = useRef<HTMLButtonElement>(null),
    input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!open) return;
    input.current?.focus();
    const outside = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener('mousedown', outside);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('mousedown', outside);
      document.removeEventListener('keydown', key);
    };
  }, [open]);
  const normalized = (text: string) =>
      text
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLocaleLowerCase('es'),
    items = library.entries
      .filter((item) => item.kind === kind && normalized(item.text).includes(normalized(search)))
      .slice(0, 20),
    included = (text: string) =>
      Array.isArray(value)
        ? appendQuickList(value, text) === value
        : appendQuickText(value, text) === value;
  const featured = library.entries.filter((item) => item.kind === kind).slice(0, 3);
  const use = (text: string) => {
    const after = Array.isArray(value)
      ? appendQuickList(value, text)
      : appendQuickText(value, text);
    if (JSON.stringify(after) === JSON.stringify(value)) return;
    setUndo({ before: value, after });
    onChange(after);
  };
  return (
    <div className={'quick-text-picker' + (beside ? ' quick-text-beside' : '')} ref={root}>
      <div className="quick-text-chips" role="group" aria-label={'Textos frecuentes de ' + label}>
        {featured.map((item) => (
          <button
            type="button"
            key={item.id}
            className="quick-text-chip"
            title={item.text}
            aria-label={'Añadir: ' + item.text}
            aria-pressed={included(item.text)}
            disabled={included(item.text)}
            onClick={() => use(item.text)}
          >
            {included(item.text) ? '✓ ' : ''}
            {item.text}
          </button>
        ))}
      </div>
      <button
        type="button"
        className="quick-text-open"
        ref={button}
        aria-expanded={open}
        aria-label={'Textos frecuentes de ' + label}
        onClick={() => setOpen((v) => !v)}
      >
        Más textos
      </button>
      {undo && JSON.stringify(undo.after) === JSON.stringify(value) && (
        <button
          type="button"
          className="quick-text-undo"
          onClick={() => {
            onChange(undo.before);
            setUndo(null);
          }}
        >
          Deshacer texto
        </button>
      )}
      {open && (
        <div className="quick-text-menu" role="region" aria-label={'Elegir texto de ' + label}>
          <input
            ref={input}
            type="search"
            aria-label={'Buscar texto de ' + label}
            placeholder="Buscar texto"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {library.error ? (
            <p role="status">{library.error}</p>
          ) : items.length ? (
            items.map((item) => (
              <button
                type="button"
                key={item.id}
                aria-pressed={included(item.text)}
                disabled={included(item.text)}
                onClick={() => use(item.text)}
              >
                {included(item.text) ? '✓ ' : ''}
                {item.text}
              </button>
            ))
          ) : (
            <p>No hay textos para esta búsqueda.</p>
          )}
        </div>
      )}
    </div>
  );
}
