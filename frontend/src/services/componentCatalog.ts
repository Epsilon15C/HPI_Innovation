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

function colLettersToIndex(ref: string): number {
  const letters = ref.replace(/[0-9]/g, '').toUpperCase();
  let col = 0;
  for (let i = 0; i < letters.length; i++) {
    col = col * 26 + (letters.charCodeAt(i) - 64);
  }
  return col - 1;
}

function normalizeHeader(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const EXCEL_HEADER_ALIASES: Record<keyof RawComponentExcelRow, readonly string[]> = {
  cylinderPn: [
    'np cilindro',
    'n p cilindro',
    'p n cilindro',
    'pn cilindro',
    'n parte cilindro',
    'parte cilindro',
  ],
  kitPn: [
    'np kit sellos',
    'np kit de sellos',
    'np kit sello',
    'np kit de sello',
    'n p kit sellos',
    'n p kit de sellos',
    'p n kit de sello',
    'p n kit de sellos',
    'pn kit de sello',
    'pn kit de sellos',
    'pn kit sellos',
    'kit de sello',
    'kit de sellos',
  ],
  componentName: ['componente', 'componentes'],
  aplicacion: ['aplicacion'],
  model: ['modelo'],
  brand: ['marca'],
  descripcion: ['descripcion sello', 'descripcion', 'sello'],
  partNumber: ['np sello', 'n p sello', 'np', 'n p', 'n parte', 'n de parte', 'p n', 'pn', 'n parte sello', 'pn sello'],
  dimensions: ['dimensiones', 'medidas'],
  quantity: ['cantidad', 'cant'],
};

type HeaderColumnMap = Partial<Record<keyof RawComponentExcelRow, number>>;

function resolveExcelHeaderMap(headerRow: string[]): HeaderColumnMap {
  const map: HeaderColumnMap = {};
  for (let idx = 0; idx < headerRow.length; idx++) {
    const norm = normalizeHeader(headerRow[idx] || '');
    if (!norm) continue;
    for (const [field, aliases] of Object.entries(EXCEL_HEADER_ALIASES) as [
      keyof RawComponentExcelRow,
      readonly string[],
    ][]) {
      if (map[field] === undefined && aliases.includes(norm)) {
        map[field] = idx;
        break;
      }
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
 * Parsea el Excel estándar de componentes y sellos mapeando columnas por nombre de encabezado
 * (independiente del orden de columnas) usando PizZip bajo demanda.
 */
export async function parseComponentExcelFile(
  file: File,
): Promise<ComponentCatalogImportEntry[]> {
  const { default: PizZip } = await import('pizzip');
  const buf = await file.arrayBuffer();
  const zip = new PizZip(buf);

  const parser = new DOMParser();
  const sharedStrings: string[] = [];
  const ssFile = zip.file('xl/sharedStrings.xml');
  if (ssFile) {
    const ssDoc = parser.parseFromString(ssFile.asText(), 'application/xml');
    for (const si of Array.from(ssDoc.getElementsByTagName('si'))) {
      sharedStrings.push(
        Array.from(si.getElementsByTagName('t'))
          .map((n) => n.textContent || '')
          .join(''),
      );
    }
  }

  const sheetFile =
    zip.file('xl/worksheets/sheet1.xml') ||
    Object.values(zip.files).find((f) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(f.name));
  if (!sheetFile) {
    throw new Error('El archivo Excel no contiene una hoja de cálculo válida.');
  }

  const sheetDoc = parser.parseFromString(sheetFile.asText(), 'application/xml');
  const rowNodes = Array.from(sheetDoc.getElementsByTagName('row'));
  const rawRows: RawComponentExcelRow[] = [];
  let headerMap: HeaderColumnMap | null = null;

  for (let rIdx = 0; rIdx < rowNodes.length; rIdx++) {
    const cells = Array.from(rowNodes[rIdx].getElementsByTagName('c'));
    const values: string[] = [];
    for (const c of cells) {
      const ref = c.getAttribute('r') || '';
      const colIdx = ref ? colLettersToIndex(ref) : values.length;
      const type = c.getAttribute('t');
      let val = '';
      if (type === 's') {
        const idx = Number(c.getElementsByTagName('v')[0]?.textContent || '-1');
        val = idx >= 0 ? sharedStrings[idx] || '' : '';
      } else if (type === 'inlineStr') {
        val = Array.from(c.getElementsByTagName('t'))
          .map((n) => n.textContent || '')
          .join('');
      } else {
        val = c.getElementsByTagName('v')[0]?.textContent || '';
      }
      values[colIdx] = val;
    }

    if (!values.some((v) => v && v.trim())) continue;

    if (!headerMap) {
      headerMap = resolveExcelHeaderMap(values);
      continue;
    }

    const pick = (key: keyof RawComponentExcelRow, fallback = '') => {
      const col = headerMap![key];
      return col !== undefined ? (values[col] ?? fallback) : fallback;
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
