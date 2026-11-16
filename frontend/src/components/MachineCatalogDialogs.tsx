import {
  cleanMachineData,
  type MachineCatalogData,
  type MachineCatalogItem,
} from '../../../shared/machine-catalog';
import { saveMachineCatalog } from '../services/machineCatalog';
import { QuickCreateDialog } from './QuickCreateDialog';

export function MachineCatalogDialog({
  machine,
  initial,
  onClose,
  onSaved,
  onUseLocal,
}: {
  machine?: MachineCatalogItem;
  initial?: Partial<MachineCatalogData>;
  onClose: () => void;
  onSaved: (item: MachineCatalogItem) => void;
  onUseLocal?: (data: MachineCatalogData) => void;
}) {
  const isEditing = !!machine;
  const title = isEditing
    ? 'Editar equipo / máquina' + (machine.code ? ' · ' + machine.code : '')
    : 'Registrar equipo / máquina';
  const saveLabel = isEditing ? 'Guardar cambios' : 'Guardar y usar';

  const data = machine?.data || initial || {};

  return (
    <QuickCreateDialog
      title={title}
      saveLabel={saveLabel}
      description="Guarda esta ficha para reutilizar descripción, marca y modelo en futuros informes. El N° de serie y el horómetro se llenan manualmente en cada evaluación."
      fields={[
        {
          key: 'descripcion',
          label: 'Descripción de la máquina',
          value: data.descripcion || '',
          required: true,
          maxLength: 300,
        },
        {
          key: 'marca',
          label: 'Marca',
          value: data.marca || '',
          required: true,
          maxLength: 250,
        },
        {
          key: 'modelo',
          label: 'Modelo',
          value: data.modelo || '',
          required: true,
          maxLength: 250,
        },
      ]}
      onClose={onClose}
      onSave={async (values) => {
        const clean = cleanMachineData(values);
        const saved = await saveMachineCatalog(
          machine?.id || crypto.randomUUID(),
          machine?.revision || 0,
          clean
        );
        onSaved(saved);
      }}
      onUseLocal={
        onUseLocal
          ? (values) => onUseLocal(cleanMachineData(values))
          : undefined
      }
    />
  );
}

export const MachineCatalogCreateDialog = MachineCatalogDialog;
export const MachineCatalogEditorDialog = MachineCatalogDialog;
