import geometry from './hpi-report-template.json';
import { dimensionLabel, dimensionNames, type DimensionFamily } from './dimension-reference';
type Input = {
  dimensiones?: Record<string, Record<string, string>>;
  dimensionUnits?: Record<string, Record<string, string>>;
};
export type WordDimensionReading = {
  key: string;
  label: string;
  value: string;
  unit: string;
  display: string;
  overflow: boolean;
};
export type WordDimensionBlock = {
  family: Exclude<DimensionFamily, 'intermedio'>;
  name: string;
  image: string;
  readings: WordDimensionReading[];
};
const families = ['camisa', 'vastago', 'tapa', 'piston'] as const;
export function wordDimensionBlocks(report: Input): WordDimensionBlock[] {
  return families.map((family) => {
    const name = dimensionNames[family];
    return {
      family,
      name,
      image: 'diagram-' + family + '.png',
      readings: geometry.dimensionFields
        .filter((field) => field.component === name)
        .map((field) => {
          const value = report.dimensiones?.[name]?.[field.key] ?? '',
            unit = report.dimensionUnits?.[name]?.[field.key] ?? '';
          const isDash = /^[-–—]+$/.test(value.trim()) || /^(?:n\/?a|\.)$/i.test(value.trim());
          const formatted = value + (value && unit && !isDash ? ' ' + unit : '');
          return {
            key: field.key,
            label: dimensionLabel(family, field.key),
            value,
            unit,
            display: formatted,
            overflow: false,
          };
        }),
    };
  });
}
const esc = (value: string) =>
  value
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
const paragraph = (value: string, bold = false, color = '000000', size = 16) =>
  `<w:p><w:pPr><w:snapToGrid w:val="0"/><w:spacing w:before="0" w:after="0" w:line="210" w:lineRule="exact"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="${size}"/><w:color w:val="${color}"/>${bold ? '<w:b/>' : ''}</w:rPr><w:t xml:space="preserve">${esc(value)}</w:t></w:r></w:p>`;
const smallBreak =
  '<w:p><w:pPr><w:snapToGrid w:val="0"/><w:spacing w:before="0" w:after="0" w:line="30" w:lineRule="exact"/></w:pPr></w:p>';
const cell = (xml: string, width: number, span = 1, fill?: string) =>
  `<w:tc><w:tcPr><w:tcW w:w="${width}" w:type="dxa"/>${span > 1 ? `<w:gridSpan w:val="${span}"/>` : ''}<w:vAlign w:val="center"/>${fill ? `<w:shd w:fill="${fill}"/>` : ''}</w:tcPr>${xml}${xml.endsWith('</w:tbl>') ? smallBreak : ''}</w:tc>`;
const row = (cells: string[]) => `<w:tr><w:trPr><w:cantSplit/></w:trPr>${cells.join('')}</w:tr>`;
const table = (widths: number[], rows: string[], border = true) =>
  `<w:tbl><w:tblPr><w:tblW w:w="${widths.reduce((a, b) => a + b, 0)}" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map((edge) => `<w:${edge} w:val="${border ? 'single' : 'nil'}" w:sz="4" w:color="7B9298"/>`).join('')}</w:tblBorders><w:tblCellMar><w:top w:w="20" w:type="dxa"/><w:bottom w:w="20" w:type="dxa"/><w:left w:w="45" w:type="dxa"/><w:right w:w="45" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${widths.map((width) => `<w:gridCol w:w="${width}"/>`).join('')}</w:tblGrid>${rows.join('')}</w:tbl>`;
type ImageXml = (block: WordDimensionBlock, width: number, height: number) => Promise<string>;
/** Only the diagrams are images; all labels and measurements remain OOXML text cells. */
export async function wordDimensionsXml(
  blocks: WordDimensionBlock[],
  image: ImageXml,
): Promise<string> {
  const build = async (block: WordDimensionBlock, half = false) => {
    const width = half ? 5200 : 10560;
    const read = (key: string) =>
      block.readings.find((r) => r.key === key) || {
        key,
        label: key,
        value: '',
        unit: '',
        display: '',
        overflow: false,
      };
    const title = row([
      cell(
        paragraph(block.name.toLocaleUpperCase('es-PE'), true, 'FFFFFF', 18),
        width,
        half ? 2 : 1,
        '1A7082',
      ),
    ]);
    if (half) {
      const extraKey = block.family === 'tapa' ? 'luz_sellados' : 'luz_sellados_piston';
      const extraLabel =
        block.family === 'tapa'
          ? 'Luz entre sellados de tapa/cilindro'
          : 'Luz entre sellados de vástago/pistón';
      const readings = [...block.readings];
      const extra = read(extraKey);
      return table(
        [3600, 1600],
        [
          title,
          row([cell(await image(block, 242, 125), width, 2)]),
          ...readings.map((r) =>
            row([cell(paragraph(r.label), 3600), cell(paragraph(r.display), 1600)]),
          ),
          ...(extra.value
            ? [row([cell(paragraph(extraLabel), 3600), cell(paragraph(extra.display), 1600)])]
            : []),
        ],
      );
    }
    if (block.family === 'vastago') {
      const legendKeys = [
        { key: 'F', label: 'Ø Interior de ojo u horquilla' },
        { key: 'G', label: 'Ø Interior de cojinete o rotula' },
        { key: 'H', label: 'Ancho ojo u horquilla' },
        { key: 'I', label: 'Long. caras Int. de horquilla' },
        { key: 'flexion', label: 'Flexión' },
        { key: 'espesor_cr', label: 'Capa de cromo' },
      ];
      const legend = table(
        [2680, 400, 980],
        legendKeys.map((item) => {
          const r = read(item.key);
          return row([
            cell(paragraph(item.label), 2680),
            cell(paragraph(item.key.length <= 2 ? item.key : '', true), 400),
            cell(paragraph(r.display), 980),
          ]);
        }),
      );
      const top = table(
        [6500, 4060],
        [row([cell(await image(block, 316, 87), 6500), cell(legend, 4060)])],
        false,
      );
      const stations = table(
        [1760, 2200, 2200, 2200, 2200],
        [
          row([
            cell(paragraph('Ø de vástago', true), 1760),
            ...['A1', 'A2', 'A3', 'A4'].map((key) =>
              cell(paragraph(key + '  ' + read(key).display), 2200),
            ),
          ]),
        ],
      );
      const lower1 = table(
        [1760, 2200, 2200, 2200, 2200],
        [
          row([
            cell(paragraph('Ø de espiga', true), 1760),
            cell(paragraph('B1  ' + read('B1').display), 2200),
            cell(paragraph('B2  ' + read('B2').display), 2200),
            cell(paragraph('C  ' + read('C').display), 2200),
            cell(paragraph('Dureza  ' + read('dureza').display), 2200),
          ]),
        ],
      );
      const lower2 = table(
        [2640, 2640, 2640, 2640],
        [
          row([
            cell(paragraph('Long. de cromado  D'), 2640),
            cell(paragraph(read('D').display), 2640),
            cell(paragraph('Long. total  E'), 2640),
            cell(paragraph(read('E').display), 2640),
          ]),
        ],
      );
      return table(
        [10560],
        [
          title,
          row([cell(top, 10560)]),
          row([cell(stations, 10560)]),
          row([cell(lower1, 10560)]),
          row([cell(lower2, 10560)]),
        ],
      );
    }
    const legend = table(
      [2680, 400, 980],
      ['F', 'G', 'H', 'I', 'D', 'E'].map((key) => {
        const r = read(key);
        return row([
          cell(paragraph(r.label.replace(/^\w+ — /, '')), 2680),
          cell(paragraph(key, true), 400),
          cell(paragraph(r.display), 980),
        ]);
      }),
    );
    const top = table(
      [6500, 4060],
      [row([cell(await image(block, 316, 87), 6500), cell(legend, 4060)])],
      false,
    );
    const stations = table(
      [1760, 2200, 2200, 2200, 2200],
      [
        row([
          cell(paragraph(block.family === 'camisa' ? 'Ø interior' : 'Ø de vástago', true), 1760),
          ...['A1', 'A2', 'A3', 'A4'].map((key) =>
            cell(paragraph(key + '  ' + read(key).display), 2200),
          ),
        ]),
      ],
    );
    const lower = table(
      [1760, 2200, 2200, 2200, 2200],
      [
        row([
          cell(paragraph('Ø de sellado', true), 1760),
          cell(paragraph('B1  ' + read('B1').display), 2200),
          cell(paragraph('B2  ' + read('B2').display), 2200),
          cell(paragraph('C  ' + read('C').display), 2200),
          cell(paragraph('Flexión  ' + read('flexion').display), 2200),
        ]),
      ],
    );
    return table(
      [10560],
      [title, row([cell(top, 10560)]), row([cell(stations, 10560)]), row([cell(lower, 10560)])],
    );
  };
  if (blocks.length !== 4 || blocks.some((b, i) => b.family !== families[i]))
    throw Error('Faltan bloques del formato dimensional Word');
  const first = await build(blocks[0]),
    second = await build(blocks[1]),
    paired = table(
      [5280, 5280],
      [row([cell(await build(blocks[2], true), 5280), cell(await build(blocks[3], true), 5280)])],
      false,
    );
  return first + smallBreak + second + smallBreak + paired + smallBreak;
}
