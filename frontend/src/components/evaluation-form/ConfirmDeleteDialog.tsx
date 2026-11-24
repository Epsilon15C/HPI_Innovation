import React from 'react';
import { Trash2 } from 'lucide-react';
import { DialogFrame } from '../DialogFrame';

interface ConfirmDeleteDialogProps {
  label: string;
  title: string;
  itemName: string;
  description: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export const ConfirmDeleteDialog: React.FC<ConfirmDeleteDialogProps> = ({
  label,
  title,
  itemName,
  description,
  confirmLabel,
  onCancel,
  onConfirm,
}) => {
  return (
    <DialogFrame label={label} onClose={onCancel}>
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: '460px',
          padding: '24px',
          borderRadius: '12px',
          background: '#ffffff',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '14px',
            marginBottom: '16px',
          }}
        >
          <div
            style={{
              background: '#fee2e2',
              color: '#dc2626',
              padding: '10px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Trash2 size={24} />
          </div>
          <div style={{ flex: 1 }}>
            <h3
              style={{
                margin: '0 0 6px 0',
                fontSize: '17px',
                fontWeight: 600,
                color: '#0f172a',
              }}
            >
              {title}
            </h3>
            <div
              style={{
                fontSize: '14px',
                fontWeight: 600,
                color: '#1e293b',
                marginBottom: '8px',
              }}
            >
              {itemName}
            </div>
            <p
              style={{
                margin: 0,
                fontSize: '13px',
                color: '#64748b',
                lineHeight: 1.5,
              }}
            >
              {description}
            </p>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '10px',
            marginTop: '20px',
          }}
        >
          <button
            type="button"
            autoFocus
            className="outline"
            onClick={onCancel}
            style={{
              padding: '8px 16px',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              color: '#475569',
              fontSize: '13px',
              fontWeight: 500,
              cursor: 'pointer',
            }}
          >
            Cancelar
          </button>
          <button
            type="button"
            className="primary"
            onClick={onConfirm}
            style={{
              padding: '8px 18px',
              borderRadius: '8px',
              border: 'none',
              background: '#dc2626',
              color: '#ffffff',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </DialogFrame>
  );
};
