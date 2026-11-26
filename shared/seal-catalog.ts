export interface SealItem {
  descripcion: string;
  partNumber: string;
  dimensions: string;
  quantity: number;
}

export interface SealKitData {
  cylinderPn: string;
  kitPn: string;
  componentName: string;
  model: string;
  brand: string;
  items: SealItem[];
}

export interface SealKit {
  id: string;
  code: string;
  revision: number;
  updatedAt: string;
  data: SealKitData;
}

export interface SealKitLookupResponse {
  matchType: 'exact_pn' | 'fallback_model' | 'search' | 'none';
  matches: SealKit[];
}

export function normalizePartNumber(value: string | undefined | null): string {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
}

export function normalizeSealText(value: string | undefined | null): string {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function sealKitSignature(data: SealKitData): string {
  const pnNorm = normalizePartNumber(data.cylinderPn);
  if (pnNorm) return `pn:${pnNorm}`;
  const kitNorm = normalizePartNumber(data.kitPn);
  const compNorm = normalizeSealText(data.componentName);
  const modelNorm = normalizeSealText(data.model);
  const brandNorm = normalizeSealText(data.brand);
  if (kitNorm) return `kit:${kitNorm}|${modelNorm}|${compNorm}`;
  return `desc:${compNorm}|${modelNorm}|${brandNorm}`;
}

export function filterSealCatalog(rows: SealKit[], query: string): SealKit[] {
  const raw = query.trim();
  if (!raw) return rows;
  const textNeedle = normalizeSealText(raw);
  const pnNeedle = normalizePartNumber(raw);
  return rows.filter((row) => {
    const d = row.data;
    if (
      normalizeSealText(
        `${row.code} ${d.cylinderPn} ${d.kitPn} ${d.componentName} ${d.model} ${d.brand}`,
      ).includes(textNeedle)
    ) {
      return true;
    }
    if (
      pnNeedle &&
      (normalizePartNumber(d.cylinderPn).includes(pnNeedle) ||
        normalizePartNumber(d.kitPn).includes(pnNeedle))
    ) {
      return true;
    }
    return d.items.some(
      (item) =>
        normalizeSealText(`${item.descripcion} ${item.partNumber} ${item.dimensions}`).includes(
          textNeedle,
        ) || (pnNeedle && normalizePartNumber(item.partNumber).includes(pnNeedle)),
    );
  });
}

export interface RawSealExcelRow {
  cylinderPn?: string | number | null;
  kitPn?: string | number | null;
  componentName?: string | number | null;
  model?: string | number | null;
  brand?: string | number | null;
  descripcion?: string | number | null;
  partNumber?: string | number | null;
  dimensions?: string | number | null;
  quantity?: string | number | null;
}

const cleanCell = (v: unknown) =>
  String(v ?? '')
    .replace(/\s+/g, ' ')
    .trim();

export function groupExcelRowsToSealKits(rows: RawSealExcelRow[]): SealKitData[] {
  const map = new Map<string, SealKitData>();
  for (const row of rows) {
    const cylinderPn = cleanCell(row.cylinderPn);
    const kitPn = cleanCell(row.kitPn);
    const componentName = cleanCell(row.componentName);
    const model = cleanCell(row.model);
    const brand = cleanCell(row.brand);
    const descripcion = cleanCell(row.descripcion);
    const partNumber = cleanCell(row.partNumber);
    const dimensions = cleanCell(row.dimensions);
    const parsedQty = Number(row.quantity);
    const quantity = Number.isFinite(parsedQty) && parsedQty > 0 ? Math.round(parsedQty) : 1;

    if (!cylinderPn && !kitPn && !componentName && !model && !brand) continue;

    const draft: SealKitData = {
      cylinderPn,
      kitPn,
      componentName,
      model,
      brand,
      items: [],
    };
    const sig = sealKitSignature(draft);
    let target = map.get(sig);
    if (!target) {
      target = draft;
      map.set(sig, target);
    } else {
      if (!target.kitPn && kitPn) target.kitPn = kitPn;
      if (!target.componentName && componentName) target.componentName = componentName;
      if (!target.model && model) target.model = model;
      if (!target.brand && brand) target.brand = brand;
    }

    if (descripcion || partNumber || dimensions) {
      target.items.push({
        descripcion: descripcion || 'SELLO',
        partNumber,
        dimensions,
        quantity,
      });
    }
  }
  return [...map.values()];
}
