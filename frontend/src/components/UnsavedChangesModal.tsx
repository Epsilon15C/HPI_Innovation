import { DialogFrame } from './DialogFrame';
import React from 'react';
import { AlertTriangle, Save, X } from 'lucide-react';

interface UnsavedChangesModalProps {
  isOpen: boolean;
  busy?: boolean;
  error?: string;
  evaluationEv: string;
  evaluationOt?: string;
  onSaveAndContinue: () => void;
  onCancel: () => void;
}

export const UnsavedChangesModal: React.FC<UnsavedChangesModalProps> = ({
  isOpen,
  busy = false,
  error = '',
  evaluationEv,
  evaluationOt,
  onSaveAndContinue,
  onCancel,
}) => {
  if (!isOpen) return null;

  return (
    <DialogFrame label="Cambios pendientes de guardar" onClose={onCancel}>
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: '440px' }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            marginBottom: '14px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                background: '#fef3c7',
                color: '#b45309',
                padding: '8px',
                borderRadius: '50%',
              }}
            >
              <AlertTriangle size={22} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '15px', color: '#0f172a' }}>
                Cambios pendientes de guardar
              </h3>
              <small style={{ color: '#64748b' }}>
                {evaluationEv} {evaluationOt ? `· OT ${evaluationOt}` : ''}
              </small>
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            className="outline"
            onClick={onCancel}
            style={{
              padding: '4px 6px',
              border: 'none',
              background: 'transparent',
              cursor: 'pointer',
            }}
          >
            <X size={18} />
          </button>
        </div>

        <p style={{ fontSize: '13px', color: '#334155', lineHeight: 1.5, margin: '0 0 16px 0' }}>
          Tienes cambios pendientes de guardar en esta evaluación. ¿Deseas guardarlos antes de
          salir?
        </p>

        {error && (
          <p role="alert" className="saved-report-error">
            {error}
          </p>
        )}

        <div
          style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '16px' }}
        >
          <button
            type="button"
            disabled={busy}
            className="outline"
            onClick={onCancel}
            style={{ fontSize: '13px', padding: '8px 16px' }}
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={busy}
            className="primary"
            onClick={onSaveAndContinue}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '13px',
              padding: '8px 16px',
            }}
          >
            <Save size={16} /> {busy ? 'Guardando…' : 'Guardar y continuar'}
          </button>
        </div>
      </div>
    </DialogFrame>
  );
};
