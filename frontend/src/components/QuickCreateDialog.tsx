import { useRef, useState } from 'react';
import { DialogFrame } from './DialogFrame';

export type QuickCreateField = {
  key: string;
  label: string;
  value?: string;
  required?: boolean;
  type?: string;
  maxLength?: number;
  pattern?: string;
};
export function QuickCreateDialog({
  title,
  fields,
  onClose,
  onSave,
  onUseLocal,
  description,
  saveLabel = 'Guardar y usar',
}: {
  title: string;
  fields: QuickCreateField[];
  onClose: () => void;
  onSave: (values: Record<string, string>) => Promise<void> | void;
  onUseLocal?: (values: Record<string, string>) => void;
  description?: string;
  saveLabel?: string;
}) {
  const [values, setValues] = useState(() =>
      Object.fromEntries(fields.map((field) => [field.key, field.value || ''])),
    ),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const form = useRef<HTMLFormElement>(null),
    pending = useRef(false);
  const close = () => {
    if (!pending.current) onClose();
  };
  const valid = () => {
    if (!form.current?.reportValidity()) return false;
    const missing = fields.find((field) => field.required && !values[field.key].trim());
    if (missing) {
      setError('Completa ' + missing.label.toLocaleLowerCase('es') + '.');
      return false;
    }
    return true;
  };
  const submit = async () => {
    if (pending.current || !valid()) return;
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      await onSave(
        Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value.trim()])),
      );
      onClose();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };
  return (
    <DialogFrame label={title} onClose={close}>
      <form
        ref={form}
        className="modal-content quick-create"
        style={{ maxWidth: 540 }}
        onSubmit={(e) => {
          e.preventDefault();
          e.stopPropagation();
          void submit();
        }}
      >
        <h2>{title}</h2>
        {description && <p>{description}</p>}
        <div className="grid-2">
          {fields.map((field) => (
            <label key={field.key} className="field">
              <span>
                {field.label}
                {field.required ? ' *' : ' (opcional)'}
              </span>
              <input
                type={field.type || 'text'}
                required={field.required}
                maxLength={field.maxLength || 250}
                pattern={field.pattern}
                value={values[field.key]}
                disabled={busy}
                onChange={(e) => setValues({ ...values, [field.key]: e.target.value })}
              />
            </label>
          ))}
        </div>
        {error && (
          <p role="alert" className="saved-report-error">
            {error}
          </p>
        )}
        <div className="button-row" style={{ marginTop: 20 }}>
          <button type="button" className="outline" disabled={busy} onClick={close}>
            Cancelar
          </button>
          {onUseLocal && (
            <button
              type="button"
              className="outline"
              disabled={busy}
              onClick={() => {
                if (valid()) {
                  onUseLocal(values);
                  onClose();
                }
              }}
            >
              Usar sólo en este informe
            </button>
          )}
          <button type="submit" className="primary" disabled={busy}>
            {busy ? 'Guardando…' : saveLabel}
          </button>
        </div>
      </form>
    </DialogFrame>
  );
}
