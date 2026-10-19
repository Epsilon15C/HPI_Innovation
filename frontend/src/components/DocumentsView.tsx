import React, { useState } from 'react';
import { FileText, FileCheck2, Upload, Download, AlertTriangle, Info, Loader2 } from 'lucide-react';
import { Evaluation } from '../types/hpi';
import { downloadGeneratedDocxApi } from '../services/api';
import { generateHpiDocxClient, triggerDocxDownload } from '../utils/docxClientGenerator';

interface DocumentsViewProps {
  records: Evaluation[];
  selectedId: string;
  onSelectEvaluation: (id: string) => void;
  onUpdate: (changes: Partial<Evaluation>) => void;
  onNotify: (msg: string) => void;
}

export const DocumentsView: React.FC<DocumentsViewProps> = ({
  records,
  selectedId,
  onSelectEvaluation,
  onUpdate,
  onNotify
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
      triggerDocxDownload(blob, fileName);
      onUpdate({ docx: fileName });
      onNotify(`¡Documento Word "${fileName}" generado y descargado exitosamente!`);
    } catch (clientErr: any) {
      console.warn('Generación en cliente falló, intentando vía backend:', clientErr);
      try {
        const result = await downloadGeneratedDocxApi(current);
        onNotify(result.message);
        if (result.success) {
          const safeOt = (current.ot || 'HPI').replace(/[^a-zA-Z0-9_-]/g, '_');
          onUpdate({
            docx: `Informe_${safeOt}_R${String(current.revision || 1).padStart(2, '0')}.docx`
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
            <small>{current.docx || 'Ningún archivo .docx seleccionado'}</small>
            <label className="upload-button">
              <Upload size={16} /> Seleccionar Word
              <input
                type="file"
                accept=".docx"
                onChange={e => {
                  const file = e.target.files?.[0];
                  if (file) {
                    onUpdate({ docx: file.name });
                    onNotify(`Archivo DOCX registrado: ${file.name}`);
                  }
                }}
              />
            </label>
          </div>

          {/* Tarjeta PDF */}
          <div className="upload-card">
            <FileCheck2 size={32} />
            <b>Archivo PDF de trabajo</b>
            <small>{current.pdf || 'Ningún archivo .pdf seleccionado'}</small>
            <label className="upload-button">
              <Upload size={16} /> Seleccionar PDF
              <input
                type="file"
                accept=".pdf"
                onChange={e => {
                  const file = e.target.files?.[0];
                  if (file) {
                    onUpdate({ pdf: file.name });
                    onNotify(`Archivo PDF registrado: ${file.name}`);
                  }
                }}
              />
            </label>
          </div>
        </div>

        <div className="upload-disclaimer">
          <Info size={17} />
          Una vez descargado y ajustado el formato en Word, exporta el PDF en tu computadora y carga ambos
          archivos aquí para habilitar la aprobación técnica.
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
