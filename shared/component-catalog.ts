export interface HydraulicComponentData {
  descripcion: string;
  marca: string;
  modelo: string;
  parte: string;
  aplicacion: string;
}

export interface HydraulicComponent {
  id: string;
  code?: string;
  revision: number;
  data: HydraulicComponentData;
  updatedAt: string;
}

export const normalizeComponentText = (value: unknown): string =>
  String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLocaleLowerCase("es");

const cleanField = (value: unknown): string =>
  String(value ?? "").replace(/\s+/g, " ").trim();

export const cleanComponentData = (
  data: Partial<HydraulicComponentData> | undefined,
): HydraulicComponentData => ({
  descripcion: cleanField(data?.descripcion),
  marca: cleanField(data?.marca),
  modelo: cleanField(data?.modelo),
  parte: cleanField(data?.parte),
  aplicacion: cleanField(data?.aplicacion),
});

export const componentSignature = (
  data: Partial<HydraulicComponentData> | undefined,
): string => {
  const clean = cleanComponentData(data);
  return [
    normalizeComponentText(clean.descripcion),
    normalizeComponentText(clean.marca),
    normalizeComponentText(clean.modelo),
    normalizeComponentText(clean.parte),
    normalizeComponentText(clean.aplicacion),
  ].join("|");
};

export const componentSubtitle = (
  data: Partial<HydraulicComponentData> | undefined,
): string => {
  const clean = cleanComponentData(data);
  const brandModel = [clean.marca, clean.modelo].filter(Boolean).join(" · ");
  const extras = [
    clean.parte ? `N/P ${clean.parte}` : "",
    clean.aplicacion,
  ].filter(Boolean);
  return [brandModel, ...extras].filter(Boolean).join(" · ");
};

export const filterComponentCatalog = (
  items: HydraulicComponent[],
  query: string,
): HydraulicComponent[] => {
  const terms = normalizeComponentText(query).split(" ").filter(Boolean);
  if (!terms.length) return items;
  return items.filter((item) => {
    const haystack = normalizeComponentText(
      [
        item.code,
        item.data.descripcion,
        item.data.marca,
        item.data.modelo,
        item.data.parte,
        item.data.aplicacion,
      ].join(" "),
    );
    return terms.every((term) => haystack.includes(term));
  });
};

// Solo rellena los 5 campos acordados; N° de serie y Tipo de cilindro permanecen sin alterar.
export const componentPatch = (
  data: HydraulicComponentData,
): HydraulicComponentData => ({
  descripcion: data.descripcion,
  marca: data.marca,
  modelo: data.modelo,
  parte: data.parte,
  aplicacion: data.aplicacion,
});
