import React from 'react';
import { Save } from 'lucide-react';
import type { Evaluation } from '../../types/hpi';
import { peruDateTime } from '../../../../shared/calendar-date';

interface ReportClosingCardProps {
  current: Evaluation;
  onSave: () => void;
  onStateChange?: (target: 'borrador' | 'finalizado') => void;
}

export const ReportClosingCard: React.FC<ReportClosingCardProps> = ({
  current,
  onSave,
  onStateChange,
}) => {
  const isFinalized = current.savedEditingStatus === 'finalizado';

  return (
    <div className="report-finish-action">
      <div className="report-closing-row">
        <div>
          <strong className="report-closing-title">Cierre y Trazabilidad del Informe</strong>
          <div className="report-closing-meta">
            <span>Estado:</span>
            <span className={`counter ${isFinalized ? 'status-approved' : ''}`}>
              {isFinalized ? 'Finalizado' : 'Borrador'}
            </span>
            {current.savedAt && (
              <span>
                · Último guardado: <strong>{peruDateTime(new Date(current.savedAt))}</strong>
              </span>
            )}
            {current.pdf && (
              <span className="report-closing-pdf-ready">· PDF oficial listo para compartir</span>
            )}
          </div>
        </div>
        <div className="report-closing-actions">
          <button className="outline" onClick={onSave} title="Guardar avance en la base de datos">
            <Save size={16} /> Guardar avance
          </button>
          {onStateChange && (
            <button
              className={isFinalized ? 'outline' : 'primary'}
              onClick={() => onStateChange(isFinalized ? 'borrador' : 'finalizado')}
              title={
                isFinalized
                  ? 'Volver a modo borrador para editar'
                  : 'Marcar informe como finalizado para revisión y entrega'
              }
            >
              {isFinalized ? 'Volver a editar' : 'Finalizar informe'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
