import React, { useState } from 'react';
import { X, AlertTriangle } from 'lucide-react';

interface ReopenModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}

export const ReopenModal: React.FC<ReopenModalProps> = ({
  isOpen,
  onClose,
  onConfirm
}) => {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleConfirm = () => {
    if (!reason.trim()) {
      setError('El motivo de reapertura es obligatorio.');
      return;
    }
    setError('');
    onConfirm(reason.trim());
    setReason('');
  };

  return (
    <div className="overlay">
      <div className="modal">
        <div className="section-head">
          <h2>Reabrir evaluación</h2>
          <button 
            className="icon-button" 
            onClick={onClose}
            aria-label="Cerrar modal"
          >
            <X size={19} />
          </button>
        </div>

        <p>
          Esta acción invalida la aprobación vigente y genera una <strong>nueva revisión</strong>.
          Los documentos ya emitidos históricamente permanecerán inmutables.
        </p>

        {error && (
          <div className="check-item" style={{ marginBottom: '12px' }}>
            <AlertTriangle size={15} />
            {error}
          </div>
        )}

        <label className="field">
          <span>Motivo obligatorio de reapertura</span>
          <textarea
            rows={4}
            value={reason}
            onChange={e => {
              setReason(e.target.value);
              if (error) setError('');
            }}
            placeholder="Describa con precisión la causa de la reapertura (ej: corrección en medición de vástago a solicitud del cliente)..."
          />
        </label>

        <div className="button-row end" style={{ marginTop: '20px' }}>
          <button className="outline" onClick={onClose}>
            Cancelar
          </button>
          <button className="primary" onClick={handleConfirm}>
            Confirmar reapertura
          </button>
        </div>
      </div>
    </div>
  );
};
