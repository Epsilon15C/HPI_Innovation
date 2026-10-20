import React from 'react';
import { ListChecks, Check, FileCheck2, Info, RotateCcw, History } from 'lucide-react';
import { Evaluation, PageId } from '../types/hpi';
import { getMissingRequirements, normalizeOt } from '../utils/hpiRules';
import { getStatusClass } from './EvaluationsTable';
import { EvaluationStepper } from './EvaluationStepper';

interface ReviewApprovalViewProps {
  current: Evaluation;
  onSubmitToReview: () => void;
  onApprove: () => void;
  onIssue: () => void;
  onOpenReopenModal: () => void;
  onNavigate: (page: PageId) => void;
  onOpenHistoryModal?: () => void;
}

export const ReviewApprovalView: React.FC<ReviewApprovalViewProps> = ({
  current,
  onSubmitToReview,
  onApprove,
  onIssue,
  onOpenReopenModal,
  onNavigate,
  onOpenHistoryModal
}) => {
  const missing = getMissingRequirements(current);
  const docsCount = Number(!!current.docx) + Number(!!current.pdf);

  return (
    <>
      <div className="page-head form-head">
        <div>
          <button className="back" onClick={() => onNavigate('evaluaciones')}>
            ← Volver a evaluaciones
          </button>
          <h1>{current.ev} · Aprobación y Emisión</h1>
          <p>
            {current.ot ? `OT ${normalizeOt(current.ot)}` : 'Sin OT asignada'} · Revisión R
            {String(current.revision).padStart(2, '0')} · {current.tipoCilindro || 'Cilindro simple'}
          </p>
        </div>
        <div className="form-head-right" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span className={`status ${getStatusClass(current.estado)}`}>
            {current.estado}
          </span>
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
        activeStep="emision"
        onStepClick={(step) => onNavigate(step.page)}
      />

      <div className="section form-section">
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
          {(current.estado === 'Aprobada' || current.estado === 'Emitida') && (
            <button
              className="outline"
              onClick={onOpenReopenModal}
              style={{ borderColor: '#d97706', color: '#b45309', display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <RotateCcw size={16} /> Corregir / Reabrir evaluación
            </button>
          )}
        </div>

        <div className="notice-security" style={{ marginTop: '22px' }}>
          <Info size={18} />
          <span>
            <strong>Decisión D-HPI-027:</strong> Cualquier usuario con acceso puede aprobar o emitir.
            No existe firma electrónica individual ni control por roles en el MVP.
          </span>
        </div>

        {/* Historial de Trazabilidad y Emisiones */}
        <div style={{ marginTop: '28px', borderTop: '1px solid #e2e8f0', paddingTop: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
            <History size={18} style={{ color: '#0284c7' }} />
            <h3 style={{ margin: 0, fontSize: '15px', color: '#0f172a' }}>
              Historial de Emisiones y Trazabilidad (R{String(current.revision).padStart(2, '0')})
            </h3>
          </div>

          <div className="history-entry">
            <div className="timeline-dot" style={{ background: '#0284c7' }} />
            <div>
              <b style={{ color: '#0f172a', fontSize: '13px' }}>
                Revisión R{String(current.revision).padStart(2, '0')} (Activa)
              </b>
              <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#64748b' }}>
                Estado: <strong>{current.estado}</strong>
              </p>
              {current.motivo && (
                <div style={{
                  marginTop: '6px',
                  background: '#fffbeb',
                  border: '1px solid #fde68a',
                  padding: '8px 10px',
                  borderRadius: '6px',
                  color: '#92400e',
                  fontSize: '12px'
                }}>
                  <strong>Motivo de reapertura:</strong> {current.motivo}
                </div>
              )}
            </div>
          </div>

          {current.emitidos.map((em, i) => (
            <div key={i} className="history-entry">
              <div className="timeline-dot" style={{ background: '#10b981' }} />
              <div>
                <b style={{ color: '#065f46', fontSize: '13px' }}>{em}</b>
                <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#64748b' }}>
                  Emisión oficial inmutable archivada con su pareja documental.
                </p>
              </div>
            </div>
          ))}

          {current.emitidos.length === 0 && !current.motivo && (
            <p style={{ fontSize: '12px', color: '#64748b', fontStyle: 'italic', margin: '8px 0 0 25px' }}>
              Esta evaluación se encuentra en su primera edición (R01). Aún no registra emisiones oficiales previas.
            </p>
          )}
        </div>
      </div>
    </>
  );
};
