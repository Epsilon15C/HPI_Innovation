import {
  groupExcelRowsToSealKits,
  type RawSealExcelRow,
  type SealKit,
  type SealKitData,
  type SealKitLookupResponse,
} from '../../../shared/seal-catalog';
import { localJson } from './customers';

export const listSealKits = (): Promise<SealKit[]> => localJson('seal-kits');

export const lookupSealKits = (params: {
  pn?: string;
  model?: string;
  brand?: string;
  q?: string;
}): Promise<SealKitLookupResponse> => {
  const qs = new URLSearchParams();
  if (params.pn?.trim()) qs.set('pn', params.pn.trim());
  if (params.model?.trim()) qs.set('model', params.model.trim());
  if (params.brand?.trim()) qs.set('brand', params.brand.trim());
  if (params.q?.trim()) qs.set('q', params.q.trim());
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return localJson('seal-kits/lookup' + suffix);
};

export const saveSealKit = (
  id: string,
  expectedRevision: number,
  data: SealKitData,
): Promise<SealKit> => localJson('seal-kits/' + id, { expectedRevision, data }, 'PUT');

export const deleteSealKit = (
  id: string,
): Promise<{ ok: boolean; id: string; code: string }> =>
  localJson('seal-kits/' + id, undefined, 'DELETE');

export const importSealKits = (
  kits: SealKitData[],
): Promise<{ imported: number; created: number; updated: number; total: number }> =>
  localJson('seal-kits/import', { kits }, 'POST');

function colLettersToIndex(ref: string): number {
  const letters = ref.replace(/[0-9]/g, '').toUpperCase();
  let col = 0;
  for (let i = 0; i < letters.length; i++) {
    col = col * 26 + (letters.charCodeAt(i) - 64);
  }
  return col - 1;
}

/**
 * Parsea un archivo Excel .xlsx en el navegador usando PizZip (ya incluido en el bundle lazy)
 * y agrupa las filas en SealKitData[] listo para /api/local/seal-kits/import.
 */
export async function parseSealExcelFile(file: File): Promise<SealKitData[]> {
  const { default: PizZip } = await import('pizzip');
  const buf = await file.arrayBuffer();
  const zip = new PizZip(buf);

  const parser = new DOMParser();
  const sharedStrings: string[] = [];
  const ssFile = zip.file('xl/sharedStrings.xml');
  if (ssFile) {
    const ssDoc = parser.parseFromString(ssFile.asText(), 'application/xml');
    const siNodes = Array.from(ssDoc.getElementsByTagName('si'));
    for (const si of siNodes) {
      const tNodes = Array.from(si.getElementsByTagName('t'));
      sharedStrings.push(tNodes.map((n) => n.textContent || '').join(''));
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
  const rawRows: RawSealExcelRow[] = [];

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

    // Saltar fila de encabezado
    if (rIdx === 0) continue;
    if (!values.some((v) => v && v.trim())) continue;

    rawRows.push({
      cylinderPn: values[0] ?? '',
      kitPn: values[1] ?? '',
      componentName: values[2] ?? '',
      model: values[3] ?? '',
      brand: values[4] ?? '',
      descripcion: values[5] ?? '',
      partNumber: values[6] ?? '',
      dimensions: values[7] ?? '',
      quantity: values[8] ?? '1',
    });
  }

  const kits = groupExcelRowsToSealKits(rawRows);
  if (!kits.length) {
    throw new Error('No se encontraron registros válidos de sellos en la hoja Excel.');
  }
  return kits;
}
