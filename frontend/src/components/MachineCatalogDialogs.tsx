import { useState } from "react";
import {
  cleanMachineData,
  type MachineCatalogData,
  type MachineCatalogItem,
} from "../../../shared/machine-catalog";
import { saveMachineCatalog } from "../services/machineCatalog";
import { ManagementEditor, ManagementField } from "./ManagementEditor";
import { QuickCreateDialog } from "./QuickCreateDialog";

export function MachineCatalogCreateDialog({
  initial,
  onClose,
  onSaved,
  onUseLocal,
}: {
  initial?: Partial<MachineCatalogData>;
  onClose: () => void;
  onSaved: (item: MachineCatalogItem) => void;
  onUseLocal?: (data: MachineCatalogData) => void;
}) {
  return (
    <QuickCreateDialog
      title="Registrar equipo / máquina"
      description="Guarda esta ficha para reutilizar descripción, marca y modelo en futuros informes. El N° de serie y el horómetro se llenan manualmente en cada evaluación."
      fields={[
        {
          key: "descripcion",
          label: "Descripción de la máquina",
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
      ]}
      onClose={onClose}
      onSave={async (values) => {
        const clean = cleanMachineData(values);
        const saved = await saveMachineCatalog(crypto.randomUUID(), 0, clean);
        onSaved(saved);
      }}
      onUseLocal={
        onUseLocal ? (values) => onUseLocal(cleanMachineData(values)) : undefined
      }
    />
  );
}

export function MachineCatalogEditorDialog({
  machine,
  onClose,
  onSaved,
}: {
  machine?: MachineCatalogItem;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [data, setData] = useState<MachineCatalogData>(
    () =>
      machine?.data || {
        descripcion: "",
        marca: "",
        modelo: "",
      },
  );
  const save = async () => {
    const clean = cleanMachineData(data);
    await saveMachineCatalog(
      machine?.id || crypto.randomUUID(),
      machine?.revision || 0,
      clean,
    );
    onSaved();
  };
  return (
    <ManagementEditor
      title={
        machine
          ? "Editar equipo " + (machine.code || "")
          : "Nuevo equipo / máquina"
      }
      onClose={onClose}
      onSave={save}
    >
      <p className="management-note">
        Los cambios aplican a futuros informes. Los informes anteriores conservan sus
        propios datos y cada N° de serie y horómetro se registran manualmente.
      </p>
      <div className="management-fields">
        <ManagementField
          label="Descripción de la máquina"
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
      </div>
    </ManagementEditor>
  );
}
