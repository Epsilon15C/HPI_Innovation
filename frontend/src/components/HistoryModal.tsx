import React from 'react';
import { History, X, RotateCcw, Calendar, CheckCircle2 } from 'lucide-react';
import { Evaluation } from '../types/hpi';
import { normalizeOt } from '../utils/hpiRules';
import { getStatusClass } from './EvaluationsTable';

interface HistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  evaluation: Evaluation | null;
  onOpenReopenModal?: () => void;
}

export const HistoryModal: React.FC<HistoryModalProps> = ({
  isOpen,
  onClose,
  evaluation,
  onOpenReopenModal,
}) => {
  if (!isOpen || !evaluation) return null;

  const canReopen = evaluation.estado === 'Aprobada' || evaluation.estado === 'Emitida';

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: '560px' }}
      >
        {/* Cabecera del modal */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            marginBottom: '16px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                background: '#e0f2fe',
                color: '#0284c7',
                padding: '8px',
                borderRadius: '50%',
              }}
            >
              <History size={22} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '15px', color: '#0f172a' }}>
                Historial y Trazabilidad de la Orden
              </h3>
              <small style={{ color: '#64748b' }}>
                {evaluation.documentCode || 'Informe'} ·{' '}
                {evaluation.ot ? `OT ${normalizeOt(evaluation.ot)}` : 'Sin OT asignada'} · Revisión
                R{String(evaluation.revision).padStart(2, '0')}
              </small>
            </div>
          </div>
          <button
            type="button"
            className="outline"
            onClick={onClose}
            style={{ padding: '4px 6px', border: 'none', background: 'transparent' }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Resumen del estado actual */}
        <div
          style={{
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: '8px',
            padding: '12px 14px',
            marginBottom: '18px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '8px',
          }}
        >
          <div>
            <div
              style={{
                fontSize: '11px',
                color: '#64748b',
                textTransform: 'uppercase',
                fontWeight: 700,
              }}
            >
              Estado Actual de la Orden
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
              <span className={`status ${getStatusClass(evaluation.estado)}`}>
                {evaluation.estado}
              </span>
              <span style={{ fontSize: '12px', color: '#475569', fontWeight: 600 }}>
                Revisión R{String(evaluation.revision).padStart(2, '0')} activa
              </span>
            </div>
          </div>

          {evaluation.fecha && (
            <div
              style={{
                fontSize: '12px',
                color: '#64748b',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              <Calendar size={14} /> Fecha: {evaluation.fecha}
            </div>
          )}
        </div>

        {/* Línea de tiempo de eventos */}
        <div
          style={{
            maxHeight: '320px',
            overflowY: 'auto',
            paddingRight: '6px',
            marginBottom: '18px',
          }}
        >
          {/* Revisión activa */}
          <div className="history-entry">
            <div className="timeline-dot" style={{ background: '#0284c7' }} />
            <div>
              <b style={{ color: '#0f172a', fontSize: '13px' }}>
                Revisión R{String(evaluation.revision).padStart(2, '0')} (Activa)
              </b>
              <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#64748b' }}>
                Fase actual: <strong>{evaluation.estado}</strong>
              </p>
              {evaluation.motivo && (
                <div
                  style={{
                    marginTop: '6px',
                    background: '#fffbeb',
                    border: '1px solid #fde68a',
                    padding: '8px 10px',
                    borderRadius: '6px',
                    color: '#92400e',
                    fontSize: '12px',
                  }}
                >
                  <strong>Motivo de reapertura registrado:</strong>
                  <div style={{ marginTop: '2px' }}>{evaluation.motivo}</div>
                </div>
              )}
            </div>
          </div>

          {/* Emisiones oficiales previas */}
          {evaluation.emitidos && evaluation.emitidos.length > 0 ? (
            evaluation.emitidos.map((em, idx) => (
              <div key={idx} className="history-entry">
                <div className="timeline-dot" style={{ background: '#10b981' }} />
                <div>
                  <b
                    style={{
                      color: '#065f46',
                      fontSize: '13px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px',
                    }}
                  >
                    <CheckCircle2 size={14} style={{ color: '#10b981' }} /> {em}
                  </b>
                  <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#64748b' }}>
                    Emisión técnica inmutable guardada en el historial oficial de HPI.
                  </p>
                </div>
              </div>
            ))
          ) : !evaluation.motivo ? (
            <div
              style={{
                padding: '8px 12px 14px 25px',
                fontSize: '12px',
                color: '#64748b',
                fontStyle: 'italic',
              }}
            >
              Esta evaluación se encuentra en su primera edición (R01). Aún no tiene emisiones
              históricas archivadas.
            </div>
          ) : null}
        </div>

        {/* Acciones y pie del modal */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderTop: '1px solid #e2e8f0',
            paddingTop: '14px',
          }}
        >
          <div>
            {canReopen && onOpenReopenModal && (
              <button
                type="button"
                className="outline"
                onClick={() => {
                  onClose();
                  onOpenReopenModal();
                }}
                style={{
                  borderColor: '#f59e0b',
                  color: '#b45309',
                  fontSize: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <RotateCcw size={14} /> Corregir / Reabrir
              </button>
            )}
          </div>

          <button
            type="button"
            className="primary"
            onClick={onClose}
            style={{ fontSize: '13px', padding: '7px 16px' }}
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
