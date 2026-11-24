import { useRef, useState, type ReactNode } from 'react';
import type { CustomField } from '../../../shared/customer';
import { DialogFrame } from './DialogFrame';

export function ManagementEditor({
  title,
  onClose,
  onSave,
  children,
  saveLabel = 'Guardar cambios',
  saveDisabled = false,
}: {
  title: string;
  onClose: () => void;
  onSave: () => Promise<void>;
  children: ReactNode;
  saveLabel?: string;
  saveDisabled?: boolean;
}) {
  const pending = useRef(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const close = () => {
    if (!pending.current) onClose();
  };
  return (
    <DialogFrame label={title} onClose={close}>
      <form
        className="modal-content management-editor"
        onSubmit={async (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (pending.current || saveDisabled) return;
          pending.current = true;
          setBusy(true);
          setError('');
          try {
            await onSave();
            onClose();
          } catch (error) {
            setError((error as Error).message);
          } finally {
            pending.current = false;
            setBusy(false);
          }
        }}
      >
        <h2>{title}</h2>
        <fieldset disabled={busy}>
          {children}
          {error && (
            <p role="alert" className="saved-report-error">
              {error}
            </p>
          )}
          <div className="button-row editor-actions">
            <button type="button" className="outline" onClick={close}>
              Cancelar
            </button>
            <button type="submit" className="primary" disabled={saveDisabled}>
              {busy ? 'Guardando…' : saveLabel}
            </button>
          </div>
        </fieldset>
      </form>
    </DialogFrame>
  );
}
export function ManagementField({
  label,
  value,
  onChange,
  required = false,
  type = 'text',
  maxLength = 300,
  readOnly = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  type?: string;
  maxLength?: number;
  readOnly?: boolean;
}) {
  return (
    <label className="field">
      <span>
        {label}
        {required ? ' *' : ''}
      </span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        type={type}
        required={required}
        maxLength={maxLength}
        readOnly={readOnly}
      />
    </label>
  );
}
export function CustomFieldsEditor({
  fields,
  onChange,
}: {
  fields: CustomField[];
  onChange: (fields: CustomField[]) => void;
}) {
  return (
    <details className="management-additional" open={fields.length > 0}>
      <summary>Campos adicionales ({fields.length})</summary>
      {fields.map((field, index) => (
        <div className="management-custom-row" key={index}>
          <ManagementField
            label={'Etiqueta ' + (index + 1)}
            value={field.label}
            required
            maxLength={80}
            onChange={(label) =>
              onChange(fields.map((item, i) => (i === index ? { ...item, label } : item)))
            }
          />
          <ManagementField
            label={'Valor ' + (index + 1)}
            value={field.value}
            maxLength={1000}
            onChange={(value) =>
              onChange(fields.map((item, i) => (i === index ? { ...item, value } : item)))
            }
          />
          <button
            type="button"
            className="outline"
            aria-label={'Quitar campo adicional ' + (index + 1)}
            onClick={() => onChange(fields.filter((_, i) => i !== index))}
          >
            Quitar
          </button>
        </div>
      ))}
      <button
        type="button"
        className="outline"
        disabled={fields.length >= 20}
        onClick={() => onChange([...fields, { label: '', value: '' }])}
      >
        Agregar campo adicional
      </button>
    </details>
  );
}
