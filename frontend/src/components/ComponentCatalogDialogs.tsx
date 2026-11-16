import {
  cleanComponentData,
  type HydraulicComponent,
  type HydraulicComponentData,
} from '../../../shared/component-catalog';
import { saveComponentCatalog } from '../services/componentCatalog';
import { QuickCreateDialog } from './QuickCreateDialog';

export function ComponentCatalogDialog({
  component,
  initial,
  onClose,
  onSaved,
  onUseLocal,
}: {
  component?: HydraulicComponent;
  initial?: Partial<HydraulicComponentData>;
  onClose: () => void;
  onSaved: (item: HydraulicComponent) => void;
  onUseLocal?: (data: HydraulicComponentData) => void;
}) {
  const isEditing = !!component;
  const title = isEditing
    ? 'Editar componente' + (component.code ? ' · ' + component.code : '')
    : 'Registrar componente';
  const saveLabel = isEditing ? 'Guardar cambios' : 'Guardar y usar';

  const data = component?.data || initial || {};

  return (
    <QuickCreateDialog
      title={title}
      saveLabel={saveLabel}
      description="Guarda esta ficha para reutilizar descripción, marca, modelo, N° de parte y aplicación en futuros informes. El N° de serie se llena manualmente en cada evaluación."
      fields={[
        {
          key: 'descripcion',
          label: 'Descripción del componente',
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
        {
          key: 'parte',
          label: 'N° de parte',
          value: data.parte || '',
          required: true,
          maxLength: 250,
        },
        {
          key: 'aplicacion',
          label: 'Aplicación del componente',
          value: data.aplicacion || '',
          required: true,
          maxLength: 300,
        },
      ]}
      onClose={onClose}
      onSave={async (values) => {
        const clean = cleanComponentData(values);
        const saved = await saveComponentCatalog(
          component?.id || crypto.randomUUID(),
          component?.revision || 0,
          clean
        );
        onSaved(saved);
      }}
      onUseLocal={
        onUseLocal
          ? (values) => onUseLocal(cleanComponentData(values))
          : undefined
      }
    />
  );
}

export const ComponentCatalogCreateDialog = ComponentCatalogDialog;
export const ComponentCatalogEditorDialog = ComponentCatalogDialog;
