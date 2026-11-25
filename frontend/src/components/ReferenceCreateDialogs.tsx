import { useState } from 'react';
import type { Contact, Customer } from '../../../shared/customer';
import { saveCustomer } from '../services/customers';
import { QuickCreateDialog } from './QuickCreateDialog';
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
export function ContactCreateDialog({
  customer,
  onClose,
  onCreated,
}: {
  customer?: Customer;
  onClose: () => void;
  onCreated: (contact: Contact, customer?: Customer) => void;
}) {
  const [id] = useState(() => crypto.randomUUID());
  return (
    <QuickCreateDialog
      title="Agregar contacto"
      onClose={onClose}
      description={
        customer
          ? 'Se añadirá a ' + customer.data.name + '.'
          : 'Se guardará sólo en este informe. Puedes vincular un cliente después.'
      }
      fields={[
        { key: 'name', label: 'Nombre del contacto', required: true, maxLength: 300 },
        { key: 'email', label: 'Correo', type: 'email', pattern: '[^\\s@]+@[^\\s@]+\\.[^\\s@]+' },
        { key: 'phone', label: 'Teléfono', type: 'tel', maxLength: 60 },
      ]}
      onSave={async (values) => {
        const contact = { id, name: values.name, email: values.email, phone: values.phone };
        const saved = customer
          ? await saveCustomer(customer.id, customer.revision, {
              ...customer.data,
              contacts: [...customer.data.contacts, contact],
            })
          : undefined;
        onCreated(contact, saved);
      }}
      onUseLocal={(values) =>
        onCreated({
          id,
          name: values.name.trim(),
          email: values.email.trim(),
          phone: values.phone.trim(),
        })
      }
    />
  );
}
