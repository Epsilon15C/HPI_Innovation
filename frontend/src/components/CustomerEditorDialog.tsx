import type { Customer } from '../../../shared/customer';
import { saveCustomer } from '../services/customers';
import { QuickCreateDialog } from './QuickCreateDialog';

export function CustomerEditorDialog({
  customer,
  onClose,
  onSaved,
  initialName = '',
  initialAtencion = '',
}: {
  customer?: Customer;
  onClose: () => void;
  onSaved: (customer: Customer) => void;
  initialName?: string;
  initialAtencion?: string;
}) {
  const isEditing = !!customer;
  const title = isEditing
    ? 'Editar cliente' + (customer.code ? ' · ' + customer.code : '')
    : 'Agregar cliente';
  const saveLabel = isEditing ? 'Guardar cambios' : 'Guardar y usar';
  const defaultName = customer?.data?.name ?? initialName;
  const defaultAtencion =
    customer?.data?.atencion ??
    (customer?.data?.contacts?.[0]?.name ?? initialAtencion);

  return (
    <QuickCreateDialog
      title={title}
      saveLabel={saveLabel}
      onClose={onClose}
      description="Razón social o nombre y Atención Sr. son obligatorios."
      fields={[
        {
          key: 'name',
          label: 'Razón social o nombre',
          value: defaultName,
          required: true,
          maxLength: 300,
        },
        {
          key: 'atencion',
          label: 'Atención Sr.',
          value: defaultAtencion,
          required: true,
          maxLength: 300,
        },
      ]}
      onSave={async (values) => {
        if (customer) {
          const updated = await saveCustomer(customer.id, customer.revision, {
            ...customer.data,
            name: values.name,
            atencion: values.atencion || '',
          });
          onSaved(updated);
        } else {
          const created = await saveCustomer(crypto.randomUUID(), 0, {
            name: values.name,
            atencion: values.atencion || '',
            ruc: '',
            address: '',
            contacts: [],
          });
          onSaved(created);
        }
      }}
    />
  );
}
