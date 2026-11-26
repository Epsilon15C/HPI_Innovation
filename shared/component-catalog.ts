export interface HydraulicComponentData {
  descripcion: string;
  marca: string;
  modelo: string;
  parte: string;
  aplicacion: string;
}

export interface ComponentSealItem {
  descripcion: string;
  partNumber: string;
  dimensions: string;
  quantity: number;
}

export interface ComponentSeals {
  kitPn: string;
  items: ComponentSealItem[];
}

export interface HydraulicComponent {
  id: string;
  code?: string;
  revision: number;
  data: HydraulicComponentData;
  seals?: ComponentSeals;
  updatedAt: string;
}

export interface ComponentCatalogImportEntry {
  data: HydraulicComponentData;
  seals: ComponentSeals;
}

export const normalizeComponentText = (value: unknown): string =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLocaleLowerCase('es');

export const normalizePartNumber = (value: unknown): string =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');

const cleanField = (value: unknown): string =>
  String(value ?? '')
    .replace(/\s+/g, ' ')
    .trim();

export const cleanComponentData = (
  data: Partial<HydraulicComponentData> | undefined,
): HydraulicComponentData => ({
  descripcion: cleanField(data?.descripcion),
  marca: cleanField(data?.marca),
  modelo: cleanField(data?.modelo),
  parte: cleanField(data?.parte),
  aplicacion: cleanField(data?.aplicacion),
});

export const cleanComponentSeals = (
  seals: Partial<ComponentSeals> | undefined,
): ComponentSeals => ({
  kitPn: cleanField(seals?.kitPn),
  items: Array.isArray(seals?.items)
    ? seals.items
        .map((item) => ({
          descripcion: cleanField(item?.descripcion),
          partNumber: cleanField(item?.partNumber),
          dimensions: cleanField(item?.dimensions),
          quantity: Math.max(1, Math.min(999, Math.round(Number(item?.quantity) || 1))),
        }))
        .filter((item) => item.descripcion || item.partNumber || item.dimensions)
        .map((item) => ({ ...item, descripcion: item.descripcion || 'SELLO' }))
    : [],
});

export const componentSignature = (data: Partial<HydraulicComponentData> | undefined): string => {
  const clean = cleanComponentData(data);
  return [
    normalizeComponentText(clean.descripcion),
    normalizeComponentText(clean.marca),
    normalizeComponentText(clean.modelo),
    normalizeComponentText(clean.parte),
    normalizeComponentText(clean.aplicacion),
  ].join('|');
};

export const componentSubtitle = (data: Partial<HydraulicComponentData> | undefined): string => {
  const clean = cleanComponentData(data);
  const brandModel = [clean.marca, clean.modelo].filter(Boolean).join(' · ');
  const extras = [clean.parte ? `N/P ${clean.parte}` : '', clean.aplicacion].filter(Boolean);
  return [brandModel, ...extras].filter(Boolean).join(' · ');
};

export const filterComponentCatalog = (
  items: HydraulicComponent[],
  query: string,
): HydraulicComponent[] => {
  const raw = query.trim();
  const terms = normalizeComponentText(raw).split(' ').filter(Boolean);
  if (!terms.length) return items;
  const pnNeedle = normalizePartNumber(raw);
  return items.filter((item) => {
    const seals = item.seals;
    const haystack = normalizeComponentText(
      [
        item.code,
        item.data.descripcion,
        item.data.marca,
        item.data.modelo,
        item.data.parte,
        item.data.aplicacion,
        seals?.kitPn || '',
        ...(seals?.items || []).flatMap((s) => [s.descripcion, s.partNumber, s.dimensions]),
      ].join(' '),
    );
    if (terms.every((term) => haystack.includes(term))) return true;
    if (
      pnNeedle &&
      (normalizePartNumber(item.data.parte).includes(pnNeedle) ||
        normalizePartNumber(seals?.kitPn).includes(pnNeedle) ||
        (seals?.items || []).some((s) => normalizePartNumber(s.partNumber).includes(pnNeedle)))
    ) {
      return true;
    }
    return false;
  });
};

// Solo rellena los 5 campos acordados; N° de serie, Tipo de cilindro y sellos internos permanecen fuera del informe.
export const componentPatch = (data: HydraulicComponentData): HydraulicComponentData => ({
  descripcion: data.descripcion,
  marca: data.marca,
  modelo: data.modelo,
  parte: data.parte,
  aplicacion: data.aplicacion,
});

export interface RawComponentExcelRow {
  cylinderPn?: string | number | null;
  kitPn?: string | number | null;
  componentName?: string | number | null;
  aplicacion?: string | number | null;
  model?: string | number | null;
  brand?: string | number | null;
  descripcion?: string | number | null;
  partNumber?: string | number | null;
  dimensions?: string | number | null;
  quantity?: string | number | null;
}

export function groupExcelRowsToComponents(
  rows: RawComponentExcelRow[],
): ComponentCatalogImportEntry[] {
  const map = new Map<string, ComponentCatalogImportEntry>();
  for (const row of rows) {
    const data = cleanComponentData({
      descripcion: cleanField(row.componentName),
      marca: cleanField(row.brand),
      modelo: cleanField(row.model),
      parte: cleanField(row.cylinderPn),
      aplicacion: cleanField(row.aplicacion),
    });
    if (!data.descripcion) continue;

    const kitPn = cleanField(row.kitPn);
    const sig = componentSignature(data);
    let target = map.get(sig);
    if (!target) {
      target = { data, seals: { kitPn, items: [] } };
      map.set(sig, target);
    } else if (!target.seals.kitPn && kitPn) {
      target.seals.kitPn = kitPn;
    }

    const sealDesc = cleanField(row.descripcion);
    const sealPn = cleanField(row.partNumber);
    const sealDims = cleanField(row.dimensions);
    const parsedQty = Number(row.quantity);
    const quantity =
      Number.isFinite(parsedQty) && parsedQty > 0 ? Math.min(999, Math.round(parsedQty)) : 1;

    if (sealDesc || sealPn || sealDims) {
      target.seals.items.push({
        descripcion: sealDesc || 'SELLO',
        partNumber: sealPn,
        dimensions: sealDims,
        quantity,
      });
    }
  }
  return [...map.values()];
}
