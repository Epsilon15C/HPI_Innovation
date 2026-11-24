import { useEffect, useState } from 'react';
import type { Evaluation } from '../types/hpi';
export function QuotationNumberField({
  current,
  onUpdate,
}: {
  current: Evaluation;
  onUpdate: (patch: Partial<Evaluation>) => void;
}) {
  const [error, setError] = useState(false),
    [retry, setRetry] = useState(0);
  useEffect(() => {
    const abort = new AbortController();
    setError(false);
    fetch('/api/local/quotation-numbers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        reportKey: current.id,
        workOrderId: current.workOrderId || null,
        customerId: current.customerId || null,
        contactId: current.contactSnapshot?.id || null,
      }),
      signal: abort.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error('No se pudo reservar');
        return response.json();
      })
      .then((result) => {
        if (!abort.signal.aborted && current.numeroCotizacion !== result.label)
          onUpdate({ numeroCotizacion: result.label });
      })
      .catch((e) => {
        if (e.name !== 'AbortError') setError(true);
      });
    return () => abort.abort();
  }, [current.id, current.workOrderId, current.customerId, current.contactSnapshot?.id, retry]);
  return (
    <label className={'field field-' + (current.numeroCotizacion && !error ? 'green' : 'yellow')}>
      <span>
        N° cotización HPI<small className="field-state">Correlativo local automático</small>
      </span>
      <input
        readOnly
        value={current.numeroCotizacion || ''}
        placeholder={error ? 'Pendiente de generar' : 'Generando…'}
      />
      {error && (
        <>
          <small role="alert">Falta confirmar el vínculo de OT/cliente.</small>
          <button type="button" className="outline" onClick={() => setRetry((n) => n + 1)}>
            Reintentar numeración
          </button>
        </>
      )}
    </label>
  );
}
