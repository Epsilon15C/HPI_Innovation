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

/**
 * Parsea el Excel de 10 columnas (P/N CILINDRO, P/N KIT DE SELLO, COMPONENTE, APLICACION,
 * MODELO, MARCA, DESCRIPCION, N. PARTE, DIMENSIONES, CANT) usando PizZip bajo demanda.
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

    if (rIdx === 0) continue;
    if (!values.some((v) => v && v.trim())) continue;

    rawRows.push({
      cylinderPn: values[0] ?? '',
      kitPn: values[1] ?? '',
      componentName: values[2] ?? '',
      aplicacion: values[3] ?? '',
      model: values[4] ?? '',
      brand: values[5] ?? '',
      descripcion: values[6] ?? '',
      partNumber: values[7] ?? '',
      dimensions: values[8] ?? '',
      quantity: values[9] ?? '1',
    });
  }

  const entries = groupExcelRowsToComponents(rawRows);
  if (!entries.length) {
    throw new Error('No se encontraron componentes válidos en la hoja Excel.');
  }
  return entries;
}
