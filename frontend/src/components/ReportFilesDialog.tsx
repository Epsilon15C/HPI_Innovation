import { useEffect, useState } from 'react';
import { DialogFrame } from './DialogFrame';
import { listReportFiles, reportFileUrl, type ReportFile } from '../services/reportFiles';
import { peruDateTime } from '../../../shared/calendar-date';
export function ReportFilesDialog({
  report,
  onClose,
}: {
  report: { id: string; documentCode?: string; ev?: string };
  onClose: () => void;
}) {
  const [rows, setRows] = useState<ReportFile[]>([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    listReportFiles(report.id)
      .then((rows) => {
        if (active) setRows(rows);
      })
      .catch((e) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [report.id]);
  return (
    <DialogFrame label="Archivos del informe" onClose={onClose}>
      <div className="modal-content management-editor">
        <div className="section-head">
          <h2>Archivos · {report.documentCode || report.ev || 'Informe'}</h2>
          <button className="outline" onClick={onClose}>
            Cerrar archivos
          </button>
        </div>
        {loading ? (
          <p>Cargando archivos…</p>
        ) : error ? (
          <p role="alert">{error}</p>
        ) : !rows.length ? (
          <p>
            Aún no se han archivado documentos. Descarga Word o PDF desde una versión guardada para
            conservarlos aquí.
          </p>
        ) : (
          <div className="report-file-list">
            {rows.map((file) => (
              <article className="report-file-row" key={file.id}>
                <div>
                  <b>
                    {file.code} · {file.format.toUpperCase()} · V
                    {String(file.revision).padStart(4, '0')}
                  </b>
                  <p>{file.filename}</p>
                  <small>
                    {peruDateTime(new Date(file.createdAt))} ·{' '}
                    {(file.size / 1024 / 1024).toFixed(2)} MiB
                  </small>
                  <details>
                    <summary>Ver identificación</summary>
                    <p>
                      SHA-256: <code>{file.sha256}</code>
                    </p>
                  </details>
                </div>
                <a className="outline" href={reportFileUrl(file.id)} download={file.filename}>
                  Descargar {file.code}
                </a>
              </article>
            ))}
          </div>
        )}
      </div>
    </DialogFrame>
  );
}
