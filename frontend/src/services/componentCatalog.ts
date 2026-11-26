import {
  groupExcelRowsToComponents,
  type ComponentCatalogImportEntry,
  type ComponentSeals,
  type HydraulicComponent,
  type HydraulicComponentData,
  type RawComponentExcelRow,
} from '../../../shared/component-catalog';
import { localJson } from './customers';

export const listComponentCatalog = (): Promise<HydraulicComponent[]> =>
  localJson('component-catalog');

export const saveComponentCatalog = (
  id: string,
  expectedRevision: number,
  data: HydraulicComponentData,
  seals?: ComponentSeals,
): Promise<HydraulicComponent> =>
  localJson(
    'component-catalog/' + id,
    seals !== undefined ? { expectedRevision, data, seals } : { expectedRevision, data },
    'PUT',
  );

export const deleteComponentCatalog = (
  id: string,
): Promise<{ ok: boolean; id: string; code: string }> =>
  localJson('component-catalog/' + id, undefined, 'DELETE');

export const importComponentCatalog = (
  entries: ComponentCatalogImportEntry[],
): Promise<{ imported: number; created: number; updated: number; total: number }> =>
  localJson('component-catalog/import', { entries }, 'POST');

function normalizeHeader(value: unknown): string {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function cellToString(value: unknown, fallback = ''): string {
  if (value === null || value === undefined) return fallback;
  return String(value);
}

const EXCEL_HEADER_MAP: Record<string, keyof RawComponentExcelRow> = {
  'np cilindro': 'cylinderPn',
  'np kit sellos': 'kitPn',
  componente: 'componentName',
  aplicacion: 'aplicacion',
  modelo: 'model',
  marca: 'brand',
  'descripcion sello': 'descripcion',
  'np sello': 'partNumber',
  dimensiones: 'dimensions',
  cantidad: 'quantity',
};

type HeaderColumnMap = Partial<Record<keyof RawComponentExcelRow, number>>;

function resolveExcelHeaderMap(headerRow: readonly unknown[]): HeaderColumnMap {
  const map: HeaderColumnMap = {};
  for (let idx = 0; idx < headerRow.length; idx++) {
    const field = EXCEL_HEADER_MAP[normalizeHeader(headerRow[idx])];
    if (field && map[field] === undefined) {
      map[field] = idx;
    }
  }
  if (map.componentName === undefined) {
    throw new Error(
      'No se encontró la columna requerida "COMPONENTE" en la primera fila. Descarga la plantilla estándar (.xlsx) para ver los encabezados esperados.',
    );
  }
  return map;
}

/**
 * Parsea la primera hoja del Excel estándar de componentes y sellos usando `read-excel-file`
 * bajo demanda y mapeando columnas por nombre de encabezado (independiente del orden).
 */
export async function parseComponentExcelFile(
  file: File,
): Promise<ComponentCatalogImportEntry[]> {
  const { readSheet } = await import('read-excel-file/browser');
  const rows = await readSheet(file);
  const rawRows: RawComponentExcelRow[] = [];
  let headerMap: HeaderColumnMap | null = null;

  for (const row of rows) {
    if (!row.some((cell) => cell !== null && cell !== undefined && String(cell).trim() !== '')) {
      continue;
    }
    if (!headerMap) {
      headerMap = resolveExcelHeaderMap(row);
      continue;
    }

    const pick = (key: keyof RawComponentExcelRow, fallback = '') => {
      const col = headerMap![key];
      return col !== undefined ? cellToString(row[col], fallback) : fallback;
    };

    rawRows.push({
      cylinderPn: pick('cylinderPn'),
      kitPn: pick('kitPn'),
      componentName: pick('componentName'),
      aplicacion: pick('aplicacion'),
      model: pick('model'),
      brand: pick('brand'),
      descripcion: pick('descripcion'),
      partNumber: pick('partNumber'),
      dimensions: pick('dimensions'),
      quantity: pick('quantity', '1'),
    });
  }

  if (!headerMap) {
    throw new Error('El archivo Excel está vacío.');
  }

  const entries = groupExcelRowsToComponents(rawRows);
  if (!entries.length) {
    throw new Error('No se encontraron componentes válidos en la hoja Excel.');
  }
  return entries;
}
