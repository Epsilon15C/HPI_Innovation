export interface MachineCatalogData {
  descripcion: string;
  marca: string;
  modelo: string;
}

export interface MachineCatalogItem {
  id: string;
  code?: string;
  revision: number;
  data: MachineCatalogData;
  updatedAt: string;
}

export const normalizeMachineText = (value: unknown): string =>
  String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLocaleLowerCase("es");

const cleanField = (value: unknown): string =>
  String(value ?? "").replace(/\s+/g, " ").trim();

export const cleanMachineData = (
  data: Partial<MachineCatalogData> | undefined,
): MachineCatalogData => ({
  descripcion: cleanField(data?.descripcion),
  marca: cleanField(data?.marca),
  modelo: cleanField(data?.modelo),
});

export const machineSignature = (
  data: Partial<MachineCatalogData> | undefined,
): string => {
  const clean = cleanMachineData(data);
  return [
    normalizeMachineText(clean.descripcion),
    normalizeMachineText(clean.marca),
    normalizeMachineText(clean.modelo),
  ].join("|");
};

export const machineSubtitle = (
  data: Partial<MachineCatalogData> | undefined,
): string => {
  const clean = cleanMachineData(data);
  return [clean.marca, clean.modelo].filter(Boolean).join(" · ");
};

export const filterMachineCatalog = (
  items: MachineCatalogItem[],
  query: string,
): MachineCatalogItem[] => {
  const terms = normalizeMachineText(query).split(" ").filter(Boolean);
  if (!terms.length) return items;
  return items.filter((item) => {
    const haystack = normalizeMachineText(
      [
        item.code,
        item.data.descripcion,
        item.data.marca,
        item.data.modelo,
      ].join(" "),
    );
    return terms.every((term) => haystack.includes(term));
  });
};

// Solo rellena los 3 campos del equipo; N° de serie de la máquina y horómetro permanecen manuales.
export const machinePatch = (data: MachineCatalogData) => ({
  maquinaDescripcion: data.descripcion,
  maquinaMarca: data.marca,
  maquinaModelo: data.modelo,
});
