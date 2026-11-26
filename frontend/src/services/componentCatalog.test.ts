import { describe, expect, it } from 'vitest';
import PizZip from 'pizzip';
import { parseComponentExcelFile } from './componentCatalog';

function makeXlsxFile(rows: string[][], name = 'test.xlsx'): File {
  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const colLetter = (idx: number) => String.fromCharCode(65 + idx);
  const sheetRows = rows
    .map(
      (r, rIdx) =>
        `<row r="${rIdx + 1}">${r
          .map(
            (v, cIdx) =>
              `<c r="${colLetter(cIdx)}${rIdx + 1}" t="inlineStr"><is><t>${esc(v)}</t></is></c>`,
          )
          .join('')}</row>`,
    )
    .join('');

  const zip = new PizZip();
  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`,
  );
  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
  );
  zip.file(
    'xl/workbook.xml',
    `<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Componentes y Sellos" sheetId="1" r:id="rId1"/></sheets></workbook>`,
  );
  zip.file(
    'xl/_rels/workbook.xml.rels',
    `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`,
  );
  zip.file(
    'xl/worksheets/sheet1.xml',
    `<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${sheetRows}</sheetData></worksheet>`,
  );
  const bytes = zip.generate({ type: 'uint8array' });
  return new File([bytes], name, {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

describe('parseComponentExcelFile (mapeo por encabezado)', () => {
  it('agrupa múltiples sellos bajo un mismo componente con encabezados estándar', async () => {
    const file = makeXlsxFile([
      [
        'NP CILINDRO',
        'NP KIT SELLOS',
        'COMPONENTE',
        'APLICACION',
        'MODELO',
        'MARCA',
        'DESCRIPCION SELLO',
        'NP SELLO',
        'DIMENSIONES',
        'CANTIDAD',
      ],
      [
        '166-2142',
        '246-5918',
        'CILINDRO DE LEVANTE',
        'CARGADOR FRONTAL',
        '950H',
        'CATERPILLAR',
        'SELLO LIMPIADOR',
        '167-2300',
        '90 x 104 x 10 mm',
        '1',
      ],
      [
        '166-2142',
        '246-5918',
        'CILINDRO DE LEVANTE',
        'CARGADOR FRONTAL',
        '950H',
        'CATERPILLAR',
        'SELLO DE VASTAGO',
        '167-2301',
        '90 x 105 x 12 mm',
        '1',
      ],
    ]);

    const entries = await parseComponentExcelFile(file);
    expect(entries).toHaveLength(1);
    expect(entries[0].data).toEqual({
      descripcion: 'CILINDRO DE LEVANTE',
      marca: 'CATERPILLAR',
      modelo: '950H',
      parte: '166-2142',
      aplicacion: 'CARGADOR FRONTAL',
    });
    expect(entries[0].seals.kitPn).toBe('246-5918');
    expect(entries[0].seals.items).toHaveLength(2);
  });

  it('mapea columnas por nombre aunque vengan desordenadas y con tildes', async () => {
    const file = makeXlsxFile([
      [
        'CANTIDAD',
        'DESCRIPCIÓN SELLO',
        'MARCA',
        'NP KIT SELLOS',
        'APLICACIÓN',
        'NP SELLO',
        'MODELO',
        'DIMENSIONES',
        'NP CILINDRO',
        'COMPONENTE',
      ],
      [
        '2',
        'O-RING',
        'KOMATSU',
        '707-99-55555',
        'EXCAVADORA',
        '07000-13050',
        'PC300',
        '50x3.5',
        '707-01-12345',
        'CILINDRO BOOM',
      ],
    ]);

    const entries = await parseComponentExcelFile(file);
    expect(entries).toHaveLength(1);
    expect(entries[0].data.descripcion).toBe('CILINDRO BOOM');
    expect(entries[0].data.marca).toBe('KOMATSU');
    expect(entries[0].data.modelo).toBe('PC300');
    expect(entries[0].data.parte).toBe('707-01-12345');
    expect(entries[0].data.aplicacion).toBe('EXCAVADORA');
    expect(entries[0].seals.kitPn).toBe('707-99-55555');
    expect(entries[0].seals.items[0]).toEqual({
      descripcion: 'O-RING',
      partNumber: '07000-13050',
      dimensions: '50x3.5',
      quantity: 2,
    });
  });

  it('rechaza con mensaje claro si falta la columna requerida COMPONENTE', async () => {
    const file = makeXlsxFile([
      ['MARCA', 'MODELO'],
      ['CAT', '950H'],
    ]);
    await expect(parseComponentExcelFile(file)).rejects.toThrow(/COMPONENTE/i);
  });
});
