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
    <div
      className="report-finish-action"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
        background: '#f8fafc',
        border: '1px solid #e2e8f0',
        borderRadius: '10px',
        padding: '16px 20px',
        marginTop: '16px',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div>
          <strong style={{ fontSize: '14px', color: '#1e293b' }}>
            Cierre y Trazabilidad del Informe
          </strong>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              flexWrap: 'wrap',
              marginTop: '4px',
              fontSize: '12px',
              color: '#64748b',
            }}
          >
            <span>Estado:</span>
            <span
              className={`counter ${isFinalized ? 'status-approved' : ''}`}
              style={{ padding: '2px 8px', fontSize: '11px', fontWeight: 600 }}
            >
              {isFinalized ? 'Finalizado' : 'Borrador'}
            </span>
            {current.savedAt && (
              <span>
                · Último guardado: <strong>{peruDateTime(new Date(current.savedAt))}</strong>
              </span>
            )}
            {current.pdf && (
              <span style={{ color: '#16a34a', fontWeight: 600 }}>
                · PDF oficial listo para compartir
              </span>
            )}
          </div>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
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
