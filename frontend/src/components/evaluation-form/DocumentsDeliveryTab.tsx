import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileCheck2,
  FileText,
  Loader2,
  Trash2,
  Upload,
} from 'lucide-react';
import type { Evaluation } from '../../types/hpi';
import {
  listReportFiles,
  prepareReportDownload,
  reportFileUrl,
  triggerReportDownload,
} from '../../services/reportFiles';

interface DocumentsDeliveryTabProps {
  current: Evaluation;
  onUpdate: (changes: Partial<Evaluation> | ((latest: Evaluation) => Partial<Evaluation>)) => void;
  onDownloadError: (msg: string) => void;
  onUploadError: (msg: string) => void;
  onUploadSuccess: (msg: string) => void;
}

export const DocumentsDeliveryTab: React.FC<DocumentsDeliveryTabProps> = ({
  current,
  onUpdate,
  onDownloadError,
  onUploadError,
  onUploadSuccess,
}) => {
  const [downloadingWord, setDownloadingWord] = useState(false);
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const handleDownloadWord = async () => {
    setDownloadingWord(true);
    onDownloadError('');
    onUploadError('');
    try {
      const { generateHpiDocxClient } = await import('../../utils/reportWord');
      const blob = await generateHpiDocxClient(current);
      const file = await prepareReportDownload(current, blob, 'docx');
      triggerReportDownload(file.url, file.name);
      const timestamp = new Date().toLocaleString('es-PE', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
      onUpdate({
        docxBaseGenerado: file.name,
        docxBaseFecha: timestamp,
      });
      onUploadSuccess(
        `¡Word base "${file.name}" descargado! Ajusta el formato si lo requieres y luego sube tu PDF final.`,
      );
    } catch (err) {
      onDownloadError((err as Error).message || 'No se pudo generar el documento Word.');
    } finally {
      setDownloadingWord(false);
    }
  };

  const handleUploadPdf = async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      onUploadError('El archivo seleccionado debe ser un documento PDF (.pdf)');
      return;
    }
    setUploadingPdf(true);
    onUploadError('');
    onUploadSuccess('');
    try {
      const buffer = await file.slice(0, 5).arrayBuffer();
      const header = new TextDecoder().decode(buffer);
      if (header !== '%PDF-') {
        throw new Error('El archivo no parece ser un PDF válido (no inicia con %PDF-).');
      }
      const result = await prepareReportDownload(current, file, 'pdf');
      setPdfPreviewUrl(result.url);
      onUpdate({ pdf: file.name });
      onUploadSuccess(`Archivo PDF oficial "${file.name}" registrado correctamente.`);
    } catch (err: any) {
      onUploadError(err.message || 'Error al procesar el archivo PDF');
    } finally {
      setUploadingPdf(false);
    }
  };

  const handleViewPdf = async () => {
    if (pdfPreviewUrl) {
      window.open(pdfPreviewUrl, '_blank');
      return;
    }
    if (current.id && current.savedAt) {
      try {
        const files = await listReportFiles(current.id);
        const pdfFile = files.find((f) => f.format === 'pdf');
        if (pdfFile) {
          window.open(reportFileUrl(pdfFile.id), '_blank');
          return;
        }
      } catch {}
    }
    onUploadError('No se encontró el archivo PDF para previsualizar. Puedes volver a cargarlo.');
  };

  const handleRemovePdf = () => {
    onUpdate({ pdf: '' });
    setPdfPreviewUrl(null);
    onUploadSuccess('');
    onUploadError('');
  };

  const handleUploadDocx = async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.docx')) {
      onUploadError('El archivo seleccionado debe ser un documento Word (.docx)');
      return;
    }
    onUploadError('');
    onUploadSuccess('');
    try {
      await prepareReportDownload(current, file, 'docx');
      onUpdate({ docx: file.name });
      onUploadSuccess(`Archivo Word ajustado "${file.name}" registrado correctamente.`);
    } catch (err: any) {
      onUploadError(err.message || 'Error al procesar el archivo Word');
    }
  };

  return (
    <div className="section form-section">
      <h2>Gestión documental y entrega del informe</h2>
      <p className="subtle">
        Descarga el informe oficial en formato Word, realiza ajustes de formato o saltos de página
        en Microsoft Word y carga el PDF final oficial para la entrega al cliente.
      </p>

      <div className="documents-grid" style={{ marginTop: '20px' }}>
        {/* Tarjeta DOCX */}
        <div className="upload-card" style={{ background: '#ffffff', border: '1px solid #cbd5e1' }}>
          <FileText size={36} style={{ color: '#007e91' }} />
          <b style={{ fontSize: '15px' }}>Documento Word editable (.docx)</b>
          <small>Plantilla oficial con datos técnicos, tablas y evidencia fotográfica.</small>

          {current.docxBaseGenerado ? (
            <div className="doc-status-badge doc-status-pending" style={{ fontSize: '12px' }}>
              <Clock size={16} style={{ flexShrink: 0 }} />
              <div>
                <span>
                  Base generado: <strong>{current.docxBaseGenerado}</strong>
                </span>
                <div style={{ fontSize: '11px', color: '#166534' }}>
                  Descargado el {current.docxBaseFecha}
                </div>
              </div>
            </div>
          ) : (
            <small style={{ color: '#64748b' }}>
              Aún no se ha descargado el Word base para esta revisión.
            </small>
          )}

          <button
            type="button"
            className="primary"
            onClick={handleDownloadWord}
            disabled={downloadingWord}
            style={{
              fontSize: '13px',
              padding: '10px 22px',
              justifyContent: 'center',
              gap: '8px',
              marginTop: '6px',
            }}
          >
            {downloadingWord ? (
              <>
                <Loader2 size={16} className="animate-spin" /> Generando Word...
              </>
            ) : (
              <>
                <Download size={16} /> Descargar Word editable (.docx)
              </>
            )}
          </button>

          <div
            style={{
              marginTop: '12px',
              width: '100%',
              borderTop: '1px dashed #e2e8f0',
              paddingTop: '12px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
            }}
          >
            <label
              className="upload-button outline"
              style={{
                fontSize: '13px',
                padding: '10px 20px',
                justifyContent: 'center',
                cursor: 'pointer',
                background: '#ffffff',
                gap: '8px',
              }}
            >
              <Upload size={16} />{' '}
              {current.docx
                ? 'Reemplazar Word ajustado (.docx)'
                : 'Subir copia de Word ajustado (.docx)'}
              <input
                type="file"
                accept=".docx"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleUploadDocx(f);
                }}
              />
            </label>
            {current.docx && (
              <small
                style={{
                  display: 'block',
                  marginTop: '6px',
                  color: '#007e91',
                  fontWeight: 600,
                  fontSize: '12px',
                }}
              >
                Word registrado: {current.docx}
              </small>
            )}
          </div>
        </div>

        {/* Tarjeta PDF */}
        <div
          className="upload-card"
          style={{
            background: current.pdf ? '#f0fdf4' : '#ffffff',
            border: current.pdf ? '1px solid #86efac' : '1px solid #cbd5e1',
          }}
        >
          <FileCheck2 size={36} style={{ color: current.pdf ? '#16a34a' : '#007e91' }} />
          <b style={{ fontSize: '15px' }}>Informe final en PDF (.pdf)</b>
          <small>
            Documento oficial exportado desde Word para visualización y entrega al cliente.
          </small>

          {current.pdf ? (
            <>
              <div
                className="doc-status-badge doc-status-success"
                style={{ fontSize: '12px', justifyContent: 'space-between' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                  <CheckCircle2 size={18} style={{ color: '#16a34a', flexShrink: 0 }} />
                  <span
                    style={{
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    PDF cargado: <strong>{current.pdf}</strong>
                  </span>
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  gap: '8px',
                  justifyContent: 'center',
                  flexWrap: 'wrap',
                  marginTop: '10px',
                }}
              >
                <button
                  type="button"
                  className="outline"
                  onClick={handleViewPdf}
                  title="Abrir el PDF oficial cargado"
                  style={{ fontSize: '13px', padding: '9px 16px', justifyContent: 'center' }}
                >
                  <ExternalLink size={15} /> Ver PDF
                </button>
                <label
                  className="upload-button outline"
                  style={{
                    fontSize: '13px',
                    padding: '9px 16px',
                    justifyContent: 'center',
                    margin: 0,
                    cursor: 'pointer',
                  }}
                >
                  <Upload size={15} /> Reemplazar
                  <input
                    type="file"
                    accept=".pdf"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUploadPdf(f);
                    }}
                  />
                </label>
                <button
                  type="button"
                  className="outline"
                  onClick={handleRemovePdf}
                  title="Quitar este PDF"
                  style={{
                    color: '#dc2626',
                    borderColor: '#fca5a5',
                    fontSize: '13px',
                    padding: '9px 12px',
                  }}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </>
          ) : (
            <div
              className={`doc-dropzone ${isDragOver ? 'is-dragover' : ''}`}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragOver(true);
              }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragOver(false);
                const f = e.dataTransfer.files?.[0];
                if (f) handleUploadPdf(f);
              }}
              style={{ width: '100%', margin: '8px 0' }}
            >
              {uploadingPdf ? (
                <div
                  style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#007e91' }}
                >
                  <Loader2 size={24} className="animate-spin" /> Procesando PDF...
                </div>
              ) : (
                <>
                  <Upload size={28} style={{ color: '#007e91' }} />
                  <span style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>
                    Arrastra tu PDF aquí o examina
                  </span>
                  <small style={{ color: '#64748b', fontSize: '11px' }}>
                    Solo archivos PDF (.pdf) hasta 30 MiB
                  </small>
                  <label
                    className="upload-button primary"
                    style={{
                      fontSize: '13px',
                      padding: '10px 22px',
                      marginTop: '6px',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      background: '#176f81',
                      color: '#ffffff',
                      borderColor: '#146e7d',
                    }}
                  >
                    <Upload size={16} /> Seleccionar archivo PDF
                    <input
                      type="file"
                      accept=".pdf"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleUploadPdf(f);
                      }}
                    />
                  </label>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
