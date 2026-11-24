import type { CylinderPiece } from './cylinder-viewer';
export type DimensionFamily = CylinderPiece | 'intermedio';
export const dimensionNames: Record<DimensionFamily, string> = {
  camisa: 'Camisa',
  vastago: 'Vástago',
  tapa: 'Tapa principal',
  piston: 'Pistón',
  intermedio: 'Cuerpo intermedio',
};
export const isIntermediate = (name: string) => /^Cuerpo intermedio(?: [1-9]\d*)?$/.test(name);
export function intermediateNames(
  values: Record<string, unknown> = {},
  units: Record<string, unknown> = {},
) {
  return [...new Set([...Object.keys(values), ...Object.keys(units)])].filter(isIntermediate);
}

export const multistageCylinder = 'Cilindro hidráulico telescópico / multietapa';
export function intermediateControls(report: {
  tipoCilindro?: string;
  numeroEtapas?: number;
  dimensiones?: Record<string, unknown>;
  dimensionUnits?: Record<string, unknown>;
}) {
  const enabled = report.tipoCilindro === multistageCylinder;
  const stages = Math.min(8, Math.max(2, Math.trunc(Number(report.numeroEtapas)) || 2));
  const capacity = enabled ? stages - 1 : 0,
    all = intermediateNames(report.dimensiones, report.dimensionUnits);
  const index = (name: string) =>
    name === 'Cuerpo intermedio' ? 1 : Number(name.slice('Cuerpo intermedio '.length));
  const names = enabled
    ? all
        .filter((name) => index(name) <= capacity)
        .sort((a, b) => index(a) - index(b))
        .slice(0, capacity)
    : [];
  const candidates = Array.from({ length: capacity }, (_, i) =>
    i === 0 ? 'Cuerpo intermedio' : 'Cuerpo intermedio ' + (i + 1),
  );
  const nextName =
    names.length < capacity ? candidates.find((name) => !all.includes(name)) || null : null;
  return {
    enabled,
    stages,
    capacity,
    names,
    hidden: all.filter((name) => !names.includes(name)),
    nextName,
  };
}

type Definition = { key: string; name: string; group: string; symbol: '' | 'Ø' };
export type DimensionReading = Definition & {
  value: string;
  unit: string;
  additional: boolean;
  label: string;
};
const item = (key: string, name: string, group: string, symbol: '' | 'Ø' = ''): Definition => ({
  key,
  name,
  group,
  symbol,
});
const stations = (name = 'interior') =>
  ['A1', 'A2', 'A3', 'A4'].map((key) => item(key, name, 'diametros', 'Ø'));
const definitions: Record<DimensionFamily, Definition[]> = {
  camisa: [
    ...stations(),
    item('C', 'exterior', 'diametros', 'Ø'),
    item('B1', 'de sellado', 'diametros', 'Ø'),
    item('B2', 'de sellado', 'diametros', 'Ø'),
    item('D', 'Longitud de bruñido', 'longitudes'),
    item('E', 'Longitud total', 'longitudes'),
    item('F', 'interior de ojo / horquilla', 'union', 'Ø'),
    item('G', 'interior de cojinete / rótula', 'union', 'Ø'),
    item('H', 'Ancho de ojo / horquilla', 'union'),
    item('I', 'Long. caras int. de horquilla', 'union'),
    item('flexion', 'Flexión', 'deformacion'),
  ],
  vastago: [
    ...stations('de vástago'),
    item('C', 'espiga', 'diametros', 'Ø'),
    item('B1', 'de espiga', 'diametros', 'Ø'),
    item('B2', 'de espiga', 'diametros', 'Ø'),
    item('D', 'Longitud de cromado', 'longitudes'),
    item('E', 'Longitud total', 'longitudes'),
    item('F', 'interior de ojo / horquilla', 'union', 'Ø'),
    item('G', 'interior de cojinete / rótula', 'union', 'Ø'),
    item('H', 'Ancho de ojo / horquilla', 'union'),
    item('I', 'Long. caras int. de horquilla', 'union'),
    item('flexion', 'Flexión', 'caracterizacion'),
    item('espesor_cr', 'Capa de cromo', 'caracterizacion'),
    item('dureza', 'Dureza', 'caracterizacion'),
  ],
  tapa: [
    item('A', 'exterior', 'diametros', 'Ø'),
    item('B', 'apoyo de sello principal', 'diametros', 'Ø'),
    item('C', 'de sellado', 'diametros', 'Ø'),
    item('D', 'Longitud total', 'otras'),
    item('luz_sellados', 'Luz entre sellados de tapa/cilindro', 'otras'),
  ],
  intermedio: [
    item('A', 'exterior cromado', 'diametros', 'Ø'),
    item('B', 'interior bruñido', 'diametros', 'Ø'),
    item('Sellado para tapa', 'de sellado para tapa', 'diametros', 'Ø'),
    item('Diámetro de sellado', 'de sellado', 'diametros', 'Ø'),
    item('C', 'Longitud cromada', 'longitudes'),
    item('D', 'Longitud bruñida', 'longitudes'),
    item('E', 'Longitud total', 'longitudes'),
    item('Flexión', 'Flexión', 'caracterizacion'),
    item('Espesor de Cr', 'Espesor de Cr', 'caracterizacion'),
    item('Dureza', 'Dureza', 'caracterizacion'),
  ],
  piston: [
    item('A', 'exterior', 'diametros', 'Ø'),
    item('B', 'interior', 'diametros', 'Ø'),
    item('C', 'de sellado', 'diametros', 'Ø'),
    item('D', 'Longitud total', 'otras'),
    item('luz_sellados_piston', 'Luz entre sellados de pistón/vástago', 'otras'),
  ],
};
const titles: Record<string, string> = {
  diametros: 'Diámetros',
  cuerpo: 'Cuerpo',
  longitudes: 'Longitudes',
  union: 'Cáncamo / horquilla',
  deformacion: 'Deformación Mecánica',
  caracterizacion: 'Caracterización mecánica y dimensional',
  otras: 'Otras medidas',
  adicionales: 'Lecturas adicionales',
};
const camisaTitles: Record<string, string> = {
  diametros: 'Diámetros Interiores y Exteriores',
  longitudes: 'Longitudes y Medidas de Carrera',
  union: 'Cáncamo / Horquilla Posterior',
  deformacion: 'Deformación Mecánica',
  adicionales: 'Lecturas adicionales',
};
const fallbackLabels: Record<string, string> = { I: 'Longitud entre caras interiores' };
export function dimensionLabel(piece: DimensionFamily, key: string) {
  const definition = definitions[piece].find((row) => row.key === key);
  if (definition)
    return `${key.length <= 3 ? key + ' — ' : ''}${definition.symbol ? definition.symbol + ' ' : ''}${definition.name}`;
  if (fallbackLabels[key]) return `${key} — ${fallbackLabels[key]}`;
  return key;
}
export function dimensionGroups(
  piece: DimensionFamily,
  values: Record<string, string> = {},
  units: Record<string, string> = {},
) {
  const fields = [...definitions[piece]],
    known = new Set(fields.map((field) => field.key));
  for (const key of new Set([...Object.keys(values), ...Object.keys(units)]))
    if (!known.has(key))
      fields.push(
        item(
          key,
          key === 'B' && piece === 'camisa' ? 'Referencia B conservada' : 'Lectura adicional',
          'adicionales',
        ),
      );
  const groups: { id: string; title: string; readings: DimensionReading[] }[] = [];
  for (const definition of fields) {
    let group = groups.find((row) => row.id === definition.group);
    if (!group) {
      const title =
        (piece === 'camisa' && camisaTitles[definition.group]) ||
        titles[definition.group] ||
        definition.group;
      group = { id: definition.group, title, readings: [] };
      groups.push(group);
    }
    group.readings.push({
      ...definition,
      value: values[definition.key] ?? '',
      unit: units[definition.key] ?? '',
      additional: !known.has(definition.key),
      label: dimensionLabel(piece, definition.key),
    });
  }
  return groups;
}

type Diagram = {
  width: number;
  height: number;
  note: string;
  labels: { ref: string; x: number; y: number }[];
};
const labels = (rows: [string, number, number][]) => rows.map(([ref, x, y]) => ({ ref, x, y }));
// Label centres in the original cropped PNG; not measured geometry.
export const dimensionDiagram: Record<DimensionFamily, Diagram> = {
  camisa: {
    width: 684,
    height: 183,
    note: '',
    labels: labels([
      ['A1', 120, 121],
      ['A2', 164, 121],
      ['A3', 210, 122],
      ['A4', 260, 122],
      ['B', 78, 121],
      ['C', 34, 121],
      ['D', 187, 54],
      ['E', 189, 35],
      ['F', 357, 70],
      ['G', 361, 155],
      ['H', 652, 115],
      ['I', 591, 117],
    ]),
  },
  vastago: {
    width: 694,
    height: 166,
    note: '',
    labels: labels([
      ['A1', 112, 99],
      ['A2', 158, 99],
      ['A3', 211, 99],
      ['A4', 260, 99],
      ['B1', 67, 67],
      ['B2', 73, 119],
      ['C', 33, 99],
      ['F', 386, 43],
      ['G', 390, 135],
      ['H', 682, 107],
      ['I', 620, 108],
    ]),
  },
  intermedio: {
    width: 573,
    height: 207,
    note: '',
    labels: labels([
      ['A', 563, 99],
      ['B', 15, 98],
      ['C', 307, 7],
      ['D', 248, 123],
      ['E', 274, 194],
    ]),
  },
  tapa: {
    width: 501,
    height: 273,
    note: '',
    labels: labels([
      ['A', 85, 145],
      ['B', 140, 145],
      ['C', 418, 145],
      ['D', 264, 38],
    ]),
  },
  piston: {
    width: 522,
    height: 280,
    note: '',
    labels: labels([
      ['A', 88, 175],
      ['B', 275, 175],
      ['C', 419, 175],
      ['D', 259, 40],
    ]),
  },
};
export function diagramAnchor(piece: DimensionFamily, key: string) {
  const ref = piece === 'camisa' && (key === 'B1' || key === 'B2') ? 'B' : key;
  return dimensionDiagram[piece].labels.find((label) => label.ref === ref) || null;
}

/** New readings use mm. Explicit and historical units are preserved without conversion. */
export function updateDimensionReading(
  values: Record<string, string>,
  units: Record<string, string>,
  key: string,
  value: string,
) {
  const nextUnits = { ...units };
  if (!values[key]?.trim() && value.trim() && units[key] === undefined)
    nextUnits[key] = key.toLowerCase() === 'dureza' ? 'HRC' : 'mm';
  return { values: { ...values, [key]: value }, units: nextUnits };
}

type Assessment = {
  status: 'empty' | 'pending' | 'ok' | 'invalid';
  message: string;
  unitInvalid?: boolean;
  mm?: number;
};
const lengthFactors: Record<string, number> = {
  mm: 1,
  cm: 10,
  m: 1000,
  µm: 0.001,
  μm: 0.001,
  um: 0.001,
  pulg: 25.4,
  'pulg.': 25.4,
  in: 25.4,
  '"': 25.4,
};
function numericReading(text: string) {
  const value = text.trim().replace(',', '.');
  if (/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(value)) return Number(value);
  const fraction = value.match(/^([+-]?)(?:(\d+)\s+)?(\d+)\/(\d+)$/);
  if (!fraction || Number(fraction[4]) === 0) return NaN;
  return (
    (fraction[1] === '-' ? -1 : 1) *
    (Number(fraction[2] || 0) + Number(fraction[3]) / Number(fraction[4]))
  );
}
/** Capture checks only: never infer historical units, tolerances or which reading is wrong. */
export function assessDimensionReadings(
  piece: DimensionFamily,
  values: Record<string, string> = {},
  units: Record<string, string> = {},
) {
  const result: Record<string, Assessment> = {};
  for (const row of dimensionGroups(piece, values, units).flatMap((group) => group.readings)) {
    const text = row.value.trim(),
      unit = row.unit.trim().toLocaleLowerCase('es');
    const geometric =
      !row.additional &&
      (row.symbol === 'Ø' || row.name.startsWith('Longitud') || row.name.startsWith('Ancho'));
    if (!text || /^[-–—]$/.test(text)) {
      result[row.key] = { status: 'empty', message: '' };
      continue;
    }
    if (!geometric) {
      result[row.key] = { status: 'ok', message: '' };
      continue;
    }
    if (/^(por medir|sin medir|pendiente|no aplica|n\/a)$/i.test(text)) {
      result[row.key] = { status: 'pending', message: 'Lectura pendiente o no aplicable' };
      continue;
    }
    const number = numericReading(text);
    if (!Number.isFinite(number) || number < 0) {
      result[row.key] = {
        status: 'invalid',
        message: number < 0 ? 'La medida no puede ser negativa' : 'Valor numérico no válido',
      };
      continue;
    }
    if (!unit) {
      result[row.key] = { status: 'pending', message: 'Falta unidad' };
      continue;
    }
    const factor = lengthFactors[unit];
    if (factor === undefined) {
      const incompatible = /^(°|hrc|hb|bar|psi|kg|n|mpa|°c)$/.test(unit);
      result[row.key] = {
        status: incompatible ? 'invalid' : 'pending',
        message: incompatible
          ? 'Unidad incompatible con una longitud'
          : 'Unidad sin equivalencia para comparar',
        unitInvalid: incompatible,
      };
      continue;
    }
    const mm = number * factor;
    result[row.key] = Number.isFinite(mm)
      ? { status: 'ok', message: '', mm }
      : { status: 'invalid', message: 'Valor fuera del rango numérico' };
  }
  const rules: Record<DimensionFamily, [string, string, boolean][]> = {
    camisa: [
      ...['A1', 'A2', 'A3', 'A4'].map((key) => [key, 'C', true] as [string, string, boolean]),
      ['D', 'E', false],
    ],
    vastago: [['D', 'E', false]],
    tapa: [
      ['B', 'A', true],
      ['C', 'A', false],
    ],
    piston: [
      ['B', 'A', true],
      ['C', 'A', false],
    ],
    intermedio: [
      ['B', 'A', true],
      ['C', 'E', false],
      ['D', 'E', false],
    ],
  };
  for (const [smaller, larger, strict] of rules[piece]) {
    const a = result[smaller]?.mm,
      b = result[larger]?.mm;
    if (a === undefined || b === undefined) continue;
    // Floating point roundoff only; this is not a mechanical tolerance.
    const epsilon = Number.EPSILON * Math.max(1, Math.abs(a), Math.abs(b)) * 8;
    if (strict ? a >= b - epsilon : a > b + epsilon) {
      const message = `Revisar ${smaller} y ${larger}: ${smaller} debe ser ${strict ? 'menor que' : 'menor o igual que'} ${larger}`;
      for (const key of [smaller, larger]) {
        const current = result[key];
        result[key] = {
          ...current,
          status: 'invalid',
          message: current.message ? current.message + '; ' + message : message,
        };
      }
    }
  }
  return result;
}
type InlinePosition = {
  x: number;
  y: number;
  rotation: number;
  span: number;
  fontSize: number;
  textAnchor: 'middle' | 'start';
};
const inline = (
  x: number,
  y: number,
  rotation = -90,
  span = 96,
  fontSize = 12,
  textAnchor: 'middle' | 'start' = 'middle',
): InlinePosition => ({ x, y, rotation, span, fontSize, textAnchor });
// Text positions beside the original dimension lines, in source-image pixels. No CAD scale.
const inlinePositions: Record<DimensionFamily, Record<string, InlinePosition>> = {
  camisa: {
    A1: inline(98, 124),
    A2: inline(144, 124),
    A3: inline(190, 124),
    A4: inline(238, 124),
    B1: inline(64, 124),
    B2: inline(64, 140),
    B: inline(52, 124),
    C: inline(15, 124, -90, 94),
    D: inline(202, 55, 0, 110, 12, 'start'),
    E: inline(202, 35, 0, 110, 12, 'start'),
    F: inline(377, 90, -90, 70),
    G: inline(390, 148, -90, 64),
    H: inline(670, 118),
    I: inline(607, 119, -90, 70),
  },
  vastago: {
    A1: inline(133, 99, -90, 74),
    A2: inline(180, 99, -90, 74),
    A3: inline(234, 99, -90, 74),
    A4: inline(281, 99, -90, 74),
    B1: inline(70, 50, 0, 90),
    B2: inline(70, 140, 0, 90),
    C: inline(16, 99, -90, 76),
    F: inline(411, 65),
    G: inline(417, 128, -90, 70),
    H: inline(660, 107, -90, 86),
    I: inline(637, 110, -90, 60),
  },
  tapa: {
    A: inline(65, 145, -90, 140, 12),
    B: inline(114, 145, -90, 84, 11),
    C: inline(455, 145, -90, 130, 12),
    D: inline(282, 39, 0, 116, 12, 'start'),
  },
  piston: {
    A: inline(145, 175, -90, 155, 12),
    B: inline(316, 172, -90, 70),
    C: inline(449, 172, -90, 94, 11),
    D: inline(285, 43, 0, 110, 12, 'start'),
  },
  intermedio: {
    A: inline(548, 98, -90, 90),
    B: inline(34, 98, -90, 78),
    C: inline(321, 10, 0, 150, 9, 'start'),
    D: inline(260, 124, 0, 170, 10, 'start'),
    E: inline(286, 195, 0, 170, 10, 'start'),
  },
};
export function dimensionAnnotations(
  piece: DimensionFamily,
  values: Record<string, string> = {},
  units: Record<string, string> = {},
) {
  const diagram = dimensionDiagram[piece],
    assessments = assessDimensionReadings(piece, values, units);
  const readings = dimensionGroups(piece, values, units)
    .flatMap((group) => group.readings)
    .filter((row) => row.value.trim() && !/^[-–—]$/.test(row.value.trim()))
    .flatMap((row) => {
      const anchor = diagramAnchor(piece, row.key),
        position = inlinePositions[piece][row.key];
      if (!anchor || !position) return [];
      const assessment = assessments[row.key],
        displayUnit = row.unit || (!row.additional && assessment.status !== 'empty' ? '?' : '');
      const text =
        (piece === 'camisa' && row.key === 'B1' ? 'B1 · ' : '') +
        (row.symbol ? row.symbol : '') +
        row.value +
        (displayUnit ? ' ' + displayUnit : '');
      const chars = Array.from(text),
        max = Math.max(6, Math.floor(position.span / (position.fontSize * 0.62))),
        lines: string[] = [];
      while (chars.length && lines.length < 2) {
        const space = chars.slice(0, max + 1).lastIndexOf(' '),
          length = chars.length > max && space >= Math.floor(max / 2) ? space : max;
        lines.push(chars.splice(0, length).join(''));
        if (chars[0] === ' ') chars.shift();
      }
      if (chars.length)
        lines[1] =
          Array.from(lines[1])
            .slice(0, max - 1)
            .join('') + '…';
      return [{ ...row, ...position, anchor, lines, ...assessment, displayUnit }];
    });
  return { readings, width: diagram.width, height: diagram.height };
}
