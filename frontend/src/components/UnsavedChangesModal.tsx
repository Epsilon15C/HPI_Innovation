import {DialogFrame} from './DialogFrame';
import React from 'react';
import { AlertTriangle, Save, LogOut, X } from 'lucide-react';

interface UnsavedChangesModalProps {
  isOpen: boolean;
  busy?: boolean;
  error?:string;
  evaluationEv: string;
  evaluationOt?: string;
  onSaveAndContinue: () => void;
  onDiscardAndContinue: () => void;
  onCancel: () => void;
}

export const UnsavedChangesModal: React.FC<UnsavedChangesModalProps> = ({
  isOpen, busy=false,error='',
  evaluationEv,
  evaluationOt,
  onSaveAndContinue,
  onDiscardAndContinue,
  onCancel
}) => {
  if (!isOpen) return null;

  return (
    <DialogFrame label="Cambios pendientes de guardar" onClose={onCancel}>
      <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '480px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ background: '#fef3c7', color: '#b45309', padding: '8px', borderRadius: '50%' }}>
              <AlertTriangle size={22} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '16px', color: '#0f172a' }}>
                Cambios pendientes de guardar
              </h3>
              <small style={{ color: '#64748b' }}>
                {evaluationEv} {evaluationOt ? `· OT ${evaluationOt}` : ''}
              </small>
            </div>
          </div>
          <button
            type="button" disabled={busy}
            className="outline"
            onClick={onCancel}
            style={{ padding: '4px 6px', border: 'none', background: 'transparent' }}
          >
            <X size={18} />
          </button>
        </div>

        <p style={{ fontSize: '13px', color: '#334155', lineHeight: 1.5, margin: '0 0 16px 0' }}>
          Tienes cambios pendientes de guardar. Puedes guardarlos ahora o conservarlos sólo en este navegador.
        </p>

        <p style={{ fontSize: '12px', color: '#64748b', margin: '0 0 20px 0', background: '#f8fafc', padding: '8px 12px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
          La copia del navegador y el informe guardado se conservan por separado.
        </p>

        {error&&<p role="alert" className="saved-report-error">{error}</p>}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <button
            type="button" disabled={busy}
            className="primary"
            onClick={onSaveAndContinue}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '10px' }}
          >
            <Save size={16} /> {busy?'Guardando…':'Guardar y continuar'}
          </button>

          <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', marginTop: '4px' }}>
            <button
              type="button" disabled={busy}
              className="outline"
              onClick={onCancel}
              style={{ fontSize: '12px', padding: '8px 14px' }}
            >
              Cancelar
            </button>
            <button
              type="button" disabled={busy}
              className="outline"
              onClick={onDiscardAndContinue}
              style={{ fontSize: '12px', padding: '8px 14px', color: '#b45309', borderColor: '#fde68a' }}
            >
              <LogOut size={13} style={{ marginRight: '4px' }} /> Conservar en navegador y salir
            </button>
          </div>
        </div>
      </div>
    </DialogFrame>
  );
};
