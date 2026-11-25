import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
export type SavedStateItem = {
  id: string;
  ev?: string;
  ot: string;
  revision: number;
  documentCode?: string;
};
export function SavedReportStateDialog({
  item,
  target,
  saveDraft,
  onClose,
  onConfirm,
}: {
  item: SavedStateItem;
  target: 'borrador' | 'finalizado';
  saveDraft: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    cancel = useRef<HTMLButtonElement>(null),
    active = useRef(false);
  useEffect(() => {
    const old = document.activeElement as HTMLElement | null;
    cancel.current?.focus();
    return () => old?.focus();
  }, []);
  const accept = async () => {
    if (active.current) return;
    active.current = true;
    setBusy(true);
    setError('');
    try {
      await onConfirm();
    } catch (e) {
      setError((e as Error).message);
      active.current = false;
      setBusy(false);
    }
  };
  return createPortal(
    <div className="overlay saved-state-confirm" style={{ zIndex: 2100 }}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={target === 'finalizado' ? 'Finalizar informe' : 'Volver a editar'}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.stopPropagation();
            if (!busy) onClose();
          }
          if (event.key === 'Tab') {
            const buttons = Array.from(
              event.currentTarget.querySelectorAll<HTMLButtonElement>('button'),
            ).filter((b) => !b.disabled);
            if (event.shiftKey && document.activeElement === buttons[0]) {
              event.preventDefault();
              buttons[buttons.length - 1]?.focus();
            } else if (!event.shiftKey && document.activeElement === buttons[buttons.length - 1]) {
              event.preventDefault();
              buttons[0]?.focus();
            }
          }
        }}
      >
        <h2>{target === 'finalizado' ? 'Finalizar informe' : 'Volver a editar'}</h2>
        <p>
          <strong>
            {item.documentCode || item.ev || 'Informe'} · OT {item.ot || 'pendiente'}
          </strong>
          <br />
          Versión guardada {item.revision}
        </p>
        <p>
          {target === 'finalizado'
            ? (saveDraft
                ? 'Se guardarán los cambios de este navegador y se bloqueará la edición.'
                : 'Se bloqueará la edición de esta versión guardada.') +
              ' Podrás verla, descargarla o volver a editarla con el botón correspondiente.'
            : 'Se habilitará la edición y se conservará la versión anterior.'}
        </p>
        {error && (
          <p role="alert" className="saved-report-error">
            {error}
          </p>
        )}
        <div className="button-row end">
          <button ref={cancel} className="outline" disabled={busy} onClick={onClose}>
            Cancelar
          </button>
          <button className="primary" disabled={busy} onClick={accept}>
            {busy ? 'Guardando…' : 'Aceptar'}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
