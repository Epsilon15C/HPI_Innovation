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
      <div className="modal-content confirm-delete-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="confirm-delete-body">
          <div className="confirm-delete-icon">
            <Trash2 size={24} />
          </div>
          <div className="confirm-delete-copy">
            <h3 className="confirm-delete-title">{title}</h3>
            <div className="confirm-delete-item">{itemName}</div>
            <p className="confirm-delete-desc">{description}</p>
          </div>
        </div>

        <div className="confirm-delete-actions">
          <button type="button" autoFocus className="outline" onClick={onCancel}>
            Cancelar
          </button>
          <button type="button" className="danger-btn" onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </DialogFrame>
  );
};
