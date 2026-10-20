import React, { useState } from 'react';
import { FileText, FileCheck2, Upload, Download, AlertTriangle, Info, Loader2, Check, Clock } from 'lucide-react';
import { Evaluation, PageId } from '../types/hpi';
import { downloadGeneratedDocxApi } from '../services/api';
import { generateHpiDocxClient, triggerDocxDownload } from '../utils/docxClientGenerator';
import { EvaluationStepper } from './EvaluationStepper';

interface DocumentsViewProps {
  records: Evaluation[];
  selectedId: string;
  onSelectEvaluation: (id: string) => void;
  onUpdate: (changes: Partial<Evaluation>) => void;
  onNotify: (msg: string) => void;
  onNavigate?: (page: PageId) => void;
}

export const DocumentsView: React.FC<DocumentsViewProps> = ({
  records,
  selectedId,
  onSelectEvaluation,
  onUpdate,
  onNotify,
  onNavigate
}) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const current = records.find(r => r.id === selectedId) || records[0];

  const handleDownloadWord = async () => {
    setIsGenerating(true);
    onNotify('Generando documento Word oficial HPI en el navegador...');
    try {
      const blob = await generateHpiDocxClient(current);
      const safeOt = (current.ot || 'HPI').replace(/[^a-zA-Z0-9_-]/g, '_');
      const fileName = `Informe_${safeOt}_R${String(current.revision || 1).padStart(2, '0')}.docx`;
      const timestamp = new Date().toLocaleString('es-PE', {
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
      });
      triggerDocxDownload(blob, fileName);
      onUpdate({
        docxBaseGenerado: fileName,
        docxBaseFecha: timestamp
      });
      onNotify(`¡Word base "${fileName}" descargado! Ajusta el formato visual en Word si lo requieres y luego sube aquí tu versión final (.docx y .pdf).`);
    } catch (clientErr: any) {
      console.warn('Generación en cliente falló, intentando vía backend:', clientErr);
      try {
        const result = await downloadGeneratedDocxApi(current);
        onNotify(result.message);
        if (result.success) {
          const safeOt = (current.ot || 'HPI').replace(/[^a-zA-Z0-9_-]/g, '_');
          const fileName = `Informe_${safeOt}_R${String(current.revision || 1).padStart(2, '0')}.docx`;
          const timestamp = new Date().toLocaleString('es-PE', {
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit'
          });
          onUpdate({
            docxBaseGenerado: fileName,
            docxBaseFecha: timestamp
          });
        }
      } catch (err: any) {
        onNotify(`Error al generar documento: ${err.message || clientErr.message}`);
      }
    } finally {
      setIsGenerating(false);
    }
  };


  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">GESTIÓN DOCUMENTAL</div>
          <h1>Pareja Documental (DOCX y PDF)</h1>
          <p>
            Generación y carga conjunta del archivo Word y PDF de trabajo correspondientes a la revisión activa.
          </p>
        </div>
      </div>

      {onNavigate && (
        <EvaluationStepper
          current={current}
          activeStep="documentos"
          onStepClick={(step) => onNavigate(step.page)}
        />
      )}

      <div className="section form-section">
        <label className="field max-width">
          <span>Seleccionar evaluación</span>
          <select
            value={current.id}
            onChange={e => onSelectEvaluation(e.target.value)}
          >
            {records.map(r => (
              <option key={r.id} value={r.id}>
                {r.ev} · {r.ot || 'Sin OT'} · R{r.revision} ({r.estado})
              </option>
            ))}
          </select>
        </label>

        <div className="warn">
          <AlertTriangle size={24} />
          <div>
            <strong>Regla confirmada: Word solo para ajustes de presentación</strong>
            <p>
              El archivo DOCX descargable es para afinar fotografías, saltos de página y presentación visual.
              Cualquier modificación a valores dimensionales, repuestos o recomendaciones técnicas debe
              realizarse en el formulario del sistema y volverse a generar.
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
                <span>Word final cargado: <strong>{current.docx}</strong></span>
              </div>
            ) : current.docxBaseGenerado ? (
              <div className="doc-status-badge doc-status-pending">
                <Clock size={14} />
                <span>Base generado: <strong>{current.docxBaseGenerado}</strong></span>
                <small>Descargado el {current.docxBaseFecha}. Pendiente de subir versión con formato final.</small>
              </div>
            ) : (
              <small>Ningún archivo .docx generado ni cargado</small>
            )}

            <label className="upload-button">
              <Upload size={16} /> {current.docx ? 'Reemplazar Word final (.docx)' : 'Subir Word final ajustado (.docx)'}
              <input
                type="file"
                accept=".docx"
                onChange={e => {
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
                <span>PDF final cargado: <strong>{current.pdf}</strong></span>
              </div>
            ) : (
              <small>Pendiente de subir el PDF exportado desde Word</small>
            )}

            <label className="upload-button">
              <Upload size={16} /> {current.pdf ? 'Reemplazar PDF oficial (.pdf)' : 'Subir PDF exportado (.pdf)'}
              <input
                type="file"
                accept=".pdf"
                onChange={e => {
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
            <strong>Flujo de maquetación oficial HPI:</strong> 1. Descarga el Word base oficial con el botón inferior. ➔ 2. Abre el archivo en Word y afina saltos de página o espaciados visuales. ➔ 3. Exporta a PDF y carga ambos archivos finales arriba para habilitar la aprobación técnica.
          </span>
        </div>

        <button
          className="primary"
          onClick={handleDownloadWord}
          disabled={isGenerating}
        >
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
