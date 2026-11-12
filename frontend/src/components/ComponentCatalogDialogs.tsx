import { useState } from "react";
import {
  cleanComponentData,
  type HydraulicComponent,
  type HydraulicComponentData,
} from "../../../shared/component-catalog";
import { saveComponentCatalog } from "../services/componentCatalog";
import { ManagementEditor, ManagementField } from "./ManagementEditor";
import { QuickCreateDialog } from "./QuickCreateDialog";

export function ComponentCatalogCreateDialog({
  initial,
  onClose,
  onSaved,
  onUseLocal,
}: {
  initial?: Partial<HydraulicComponentData>;
  onClose: () => void;
  onSaved: (item: HydraulicComponent) => void;
  onUseLocal?: (data: HydraulicComponentData) => void;
}) {
  return (
    <QuickCreateDialog
      title="Registrar componente"
      description="Guarda esta ficha para reutilizar descripción, marca, modelo, N° de parte y aplicación en futuros informes. El N° de serie se llena manualmente en cada evaluación."
      fields={[
        {
          key: "descripcion",
          label: "Descripción del componente",
          value: initial?.descripcion || "",
          required: true,
          maxLength: 300,
        },
        {
          key: "marca",
          label: "Marca",
          value: initial?.marca || "",
          required: true,
          maxLength: 250,
        },
        {
          key: "modelo",
          label: "Modelo",
          value: initial?.modelo || "",
          required: true,
          maxLength: 250,
        },
        {
          key: "parte",
          label: "N° de parte",
          value: initial?.parte || "",
          required: true,
          maxLength: 250,
        },
        {
          key: "aplicacion",
          label: "Aplicación del componente",
          value: initial?.aplicacion || "",
          required: true,
          maxLength: 300,
        },
      ]}
      onClose={onClose}
      onSave={async (values) => {
        const clean = cleanComponentData(values);
        const saved = await saveComponentCatalog(crypto.randomUUID(), 0, clean);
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

export function ComponentCatalogEditorDialog({
  component,
  onClose,
  onSaved,
}: {
  component?: HydraulicComponent;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [data, setData] = useState<HydraulicComponentData>(
    () =>
      component?.data || {
        descripcion: "",
        marca: "",
        modelo: "",
        parte: "",
        aplicacion: "",
      },
  );
  const save = async () => {
    const clean = cleanComponentData(data);
    await saveComponentCatalog(
      component?.id || crypto.randomUUID(),
      component?.revision || 0,
      clean,
    );
    onSaved();
  };
  return (
    <ManagementEditor
      title={
        component
          ? "Editar componente " + (component.code || "")
          : "Nuevo componente hidráulico"
      }
      onClose={onClose}
      onSave={save}
    >
      <p className="management-note">
        Los cambios aplican a futuros informes. Los informes anteriores
        conservan sus propios datos y cada N° de serie se registra manualmente.
      </p>
      <div className="management-fields">
        <ManagementField
          label="Descripción del componente"
          value={data.descripcion}
          required
          maxLength={300}
          onChange={(descripcion) => setData({ ...data, descripcion })}
        />
        <ManagementField
          label="Marca"
          value={data.marca}
          required
          maxLength={250}
          onChange={(marca) => setData({ ...data, marca })}
        />
        <ManagementField
          label="Modelo"
          value={data.modelo}
          required
          maxLength={250}
          onChange={(modelo) => setData({ ...data, modelo })}
        />
        <ManagementField
          label="N° de parte"
          value={data.parte}
          required
          maxLength={250}
          onChange={(parte) => setData({ ...data, parte })}
        />
        <ManagementField
          label="Aplicación del componente"
          value={data.aplicacion}
          required
          maxLength={300}
          onChange={(aplicacion) => setData({ ...data, aplicacion })}
        />
      </div>
    </ManagementEditor>
  );
}
