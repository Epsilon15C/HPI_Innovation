import React, { useState } from 'react';
import {
  FileText,
  FileCheck2,
  Upload,
  Download,
  AlertTriangle,
  Info,
  Loader2,
  Check,
  Clock,
  History,
} from 'lucide-react';
import { Evaluation, PageId } from '../types/hpi';
import { normalizeOt } from '../utils/hpiRules';
import { getStatusClass } from './EvaluationsTable';
import { EvaluationStepper } from './EvaluationStepper';

interface DocumentsViewProps {
  current: Evaluation;
  onUpdate: (changes: Partial<Evaluation>) => void;
  onNotify: (msg: string) => void;
  onNavigate: (page: PageId) => void;
  onOpenHistoryModal?: () => void;
}

export const DocumentsView: React.FC<DocumentsViewProps> = ({
  current,
  onUpdate,
  onNotify,
  onNavigate,
  onOpenHistoryModal,
}) => {
  const [isGenerating, setIsGenerating] = useState(false);

  const handleDownloadWord = async () => {
    setIsGenerating(true);
    onNotify('Generando documento Word oficial HPI en el navegador...');
    try {
      const { generateHpiDocxClient, triggerDocxDownload } =
        await import('../utils/docxClientGenerator');
      const blob = await generateHpiDocxClient(current);
      const safeOt = (current.ot || 'HPI').replace(/[^a-zA-Z0-9_-]/g, '_');
      const fileName = `Informe_${safeOt}_R${String(current.revision || 1).padStart(2, '0')}.docx`;
      const timestamp = new Date().toLocaleString('es-PE', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
      triggerDocxDownload(blob, fileName);
      onUpdate({
        docxBaseGenerado: fileName,
        docxBaseFecha: timestamp,
      });
      onNotify(
        `¡Word base "${fileName}" descargado! Ajusta el formato visual en Word si lo requieres y luego sube aquí tu versión final (.docx y .pdf).`,
      );
    } catch (err: any) {
      console.error('Error al generar documento Word en el navegador:', err);
      onNotify(`Error al generar documento Word: ${err.message || 'Error desconocido'}`);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <>
      <div className="page-head form-head">
        <div>
          <button className="back" onClick={() => onNavigate('evaluaciones')}>
            ← Volver a evaluaciones
          </button>
          <h1>{current.documentCode || 'Informe'} · Maquetación Documental</h1>
          <p>
            {current.ot ? `OT ${normalizeOt(current.ot)}` : 'Sin OT asignada'} · Revisión R
            {String(current.revision).padStart(2, '0')} ·{' '}
            {current.tipoCilindro || 'Cilindro simple'}
          </p>
        </div>
        <div
          className="form-head-right"
          style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}
        >
          <span className={`status ${getStatusClass(current.estado)}`}>{current.estado}</span>
          {onOpenHistoryModal && (
            <button
              type="button"
              className="outline"
              onClick={onOpenHistoryModal}
              title="Ver historial de revisiones y trazabilidad de esta orden"
              style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '12px' }}
            >
              <History size={14} /> Historial
            </button>
          )}
        </div>
      </div>

      <EvaluationStepper
        current={current}
        activeStep="documentos"
        onStepClick={(step) => onNavigate(step.page)}
      />

      <div className="section form-section">
        <div className="warn">
          <AlertTriangle size={24} />
          <div>
            <strong>Regla confirmada: Word solo para ajustes de presentación</strong>
            <p>
              El archivo DOCX descargable es para afinar fotografías, saltos de página y
              presentación visual. Cualquier modificación a valores dimensionales, repuestos o
              recomendaciones técnicas debe realizarse en el formulario del sistema y volverse a
              generar.
            </p>
          </div>
        </div>

        <div className="documents-grid">
          {/* Tarjeta DOCX */}
          <div className="upload-card">
            <FileText size={32} />
            <b>Archivo DOCX de trabajo</b>

            {current.docx ? (
              <div className="doc-status-badge doc-status-success">
                <Check size={14} />
                <span>
                  Word final cargado: <strong>{current.docx}</strong>
                </span>
              </div>
            ) : current.docxBaseGenerado ? (
              <div className="doc-status-badge doc-status-pending">
                <Clock size={14} />
                <span>
                  Base generado: <strong>{current.docxBaseGenerado}</strong>
                </span>
                <small>
                  Descargado el {current.docxBaseFecha}. Pendiente de subir versión con formato
                  final.
                </small>
              </div>
            ) : (
              <small>Ningún archivo .docx generado ni cargado</small>
            )}

            <label className="upload-button">
              <Upload size={16} />{' '}
              {current.docx ? 'Reemplazar Word final (.docx)' : 'Subir Word final ajustado (.docx)'}
              <input
                type="file"
                accept=".docx"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    onUpdate({ docx: file.name });
                    onNotify(`Archivo DOCX final registrado: ${file.name}`);
                  }
                }}
              />
            </label>
          </div>

          {/* Tarjeta PDF */}
          <div className="upload-card">
            <FileCheck2 size={32} />
            <b>Archivo PDF de trabajo</b>

            {current.pdf ? (
              <div className="doc-status-badge doc-status-success">
                <Check size={14} />
                <span>
                  PDF final cargado: <strong>{current.pdf}</strong>
                </span>
              </div>
            ) : (
              <small>Pendiente de subir el PDF exportado desde Word</small>
            )}

            <label className="upload-button">
              <Upload size={16} />{' '}
              {current.pdf ? 'Reemplazar PDF oficial (.pdf)' : 'Subir PDF exportado (.pdf)'}
              <input
                type="file"
                accept=".pdf"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    onUpdate({ pdf: file.name });
                    onNotify(`Archivo PDF oficial registrado: ${file.name}`);
                  }
                }}
              />
            </label>
          </div>
        </div>

        <div className="upload-disclaimer">
          <Info size={18} style={{ flexShrink: 0 }} />
          <span>
            <strong>Flujo de maquetación oficial HPI:</strong> 1. Descarga el Word base oficial con
            el botón inferior. ➔ 2. Abre el archivo en Word y afina saltos de página o espaciados
            visuales. ➔ 3. Exporta a PDF y carga ambos archivos finales arriba para habilitar la
            aprobación técnica.
          </span>
        </div>

        <button className="primary" onClick={handleDownloadWord} disabled={isGenerating}>
          {isGenerating ? (
            <>
              <Loader2 size={16} className="animate-spin" /> Generando informe Word...
            </>
          ) : (
            <>
              <Download size={16} /> Descargar Word editable (Plantilla HPI-OP-F004)
            </>
          )}
        </button>
      </div>
    </>
  );
};
