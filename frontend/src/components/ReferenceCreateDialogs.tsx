import type { Customer } from '../../../shared/customer';
import { CustomerEditorDialog } from './CustomerEditorDialog';

export function CustomerCreateDialog({
  onClose,
  onCreated,
  initialName = '',
  initialAtencion = '',
}: {
  onClose: () => void;
  onCreated: (customer: Customer) => void;
  initialName?: string;
  initialAtencion?: string;
}) {
  return (
    <CustomerEditorDialog
      onClose={onClose}
      onSaved={onCreated}
      initialName={initialName}
      initialAtencion={initialAtencion}
    />
  );
}
