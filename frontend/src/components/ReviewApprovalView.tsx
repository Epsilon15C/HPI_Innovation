import React from 'react';
import { ListChecks, Check, FileCheck2, Info } from 'lucide-react';
import { Evaluation } from '../types/hpi';
import { getMissingRequirements } from '../utils/hpiRules';

interface ReviewApprovalViewProps {
  records: Evaluation[];
  selectedId: string;
  onSelectEvaluation: (id: string) => void;
  onSubmitToReview: () => void;
  onApprove: () => void;
  onIssue: () => void;
}

export const ReviewApprovalView: React.FC<ReviewApprovalViewProps> = ({
  records,
  selectedId,
  onSelectEvaluation,
  onSubmitToReview,
  onApprove,
  onIssue
}) => {
  const current = records.find(r => r.id === selectedId) || records[0];
  const missing = getMissingRequirements(current);
  const docsCount = Number(!!current.docx) + Number(!!current.pdf);

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">FLUJO DE ESTADOS</div>
          <h1>Revisión, Aprobación y Emisión</h1>
          <p>
            Control del ciclo de vida del informe técnico según las reglas de negocio confirmadas.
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
                {r.ev} · {r.ot || 'Sin OT'} · {r.estado}
              </option>
            ))}
          </select>
        </label>

        {/* Línea de etapas */}
        <div className="workflow">
          <div>
            <span className="step-dot">1</span>
            <b>Borrador</b>
            <small>Edición libre sin obligatoriedad</small>
          </div>
          <div>
            <span className="step-dot">2</span>
            <b>En revisión</b>
            <small>Mínimos de validación completos</small>
          </div>
          <div>
            <span className="step-dot">3</span>
            <b>Aprobada</b>
            <small>Pareja DOCX/PDF cargada</small>
          </div>
          <div>
            <span className="step-dot">4</span>
            <b>Emitida</b>
            <small>Historial inmutable definitivo</small>
          </div>
        </div>

        {/* Indicadores de requisitos */}
        <div className="review-stats">
          <div>
            <strong>{missing.length}</strong>
            <span>Requisitos faltantes</span>
          </div>
          <div>
            <strong>{docsCount}/2</strong>
            <span>Pareja DOCX y PDF</span>
          </div>
          <div>
            <strong>R{String(current.revision).padStart(2, '0')}</strong>
            <span>Revisión actual</span>
          </div>
        </div>

        {/* Acciones principales */}
        <div className="button-row">
          <button 
            className="outline" 
            onClick={onSubmitToReview}
            disabled={current.estado !== 'Borrador'}
          >
            <ListChecks size={16} /> Enviar a revisión
          </button>
          <button 
            className="primary" 
            onClick={onApprove}
            disabled={current.estado !== 'En revisión'}
          >
            <Check size={16} /> Aprobar evaluación
          </button>
          <button 
            className="outline" 
            onClick={onIssue}
            disabled={current.estado !== 'Aprobada'}
          >
            <FileCheck2 size={16} /> Emitir oficialmente
          </button>
        </div>

        <div className="notice-security" style={{ marginTop: '22px' }}>
          <Info size={18} />
          <span>
            <strong>Decisión D-HPI-027:</strong> Cualquier usuario con acceso puede aprobar o emitir.
            No existe firma electrónica individual ni control por roles en el MVP.
          </span>
        </div>
      </div>
    </>
  );
};
