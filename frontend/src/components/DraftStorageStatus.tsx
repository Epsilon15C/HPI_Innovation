import type { Evaluation } from '../types/hpi';
import { localDateISO } from '../../../shared/calendar-date';
import './draft-storage.css';
export function downloadDraftRecovery(records: Evaluation[]) {
  const data = {
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      reports: records.map(({ componentes, ...report }) => report),
    },
    url = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
    ),
    link = document.createElement('a');
  link.href = url;
  link.download = 'Borradores_HPI_' + localDateISO() + '.json';
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function DraftStorageStatus({
  status,
  error,
  records,
  onRetry,
  showSuccess,
}: {
  status: 'saving' | 'saved' | 'error';
  error: string;
  records: Evaluation[];
  onRetry: () => void;
  showSuccess: boolean;
}) {
  if (status !== 'error')
    return showSuccess ? (
      <p className="draft-storage-status" role="status">
        {status === 'saving'
          ? 'Guardando borrador en este navegador…'
          : 'Borrador guardado en este navegador'}
      </p>
    ) : null;
  return (
    <div className="draft-storage-error" role="alert">
      <p>{error}</p>
      <div>
        <button type="button" onClick={onRetry}>
          Reintentar copia local
        </button>
        <button
          type="button"
          onClick={() => downloadDraftRecovery(records)}
          disabled={!records.length}
        >
          Descargar copia
        </button>
      </div>
    </div>
  );
}
