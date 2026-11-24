import { reportHeader } from './report-header';
import {
  dimensionGroups,
  intermediateControls,
  multistageCylinder,
  type DimensionFamily,
} from './dimension-reference';
type PhotoItem = {
  id: string;
  nombre: string;
  dataUrl: string;
  rotation?: 0 | 90 | 180 | 270;
  orientationMode?: 'auto' | 'manual';
  naturalWidth?: number;
  naturalHeight?: number;
};
type Spare = { item: number; descripcion: string; np: string; cantidad: string };
type LayoutInput = {
  formatDate?: string;
  formatCode?: string;
  cliente: string;
  ot: string;
  fecha: string;
  atencion: string;
  referencia: string;
  guia: string;
  descripcion: string;
  modelo: string;
  marca: string;
  aplicacion: string;
  serie: string;
  parte: string;
  horas: string;
  maquinaDescripcion: string;
  maquinaModelo: string;
  maquinaMarca: string;
  maquinaSerie: string;
  maquinaReferencia?: string;
  horometro: string;
  recepcionFoto: PhotoItem | null;
  recepcionComentario?: string;
  tipoCilindro: string;
  numeroEtapas: number;
  componentesEvaluados: {
    id: string;
    tipo: string;
    posicion?: string;
    fotos: PhotoItem[];
    comentario: string;
    recomendacion: string;
    numeroParte?: string;
    mediciones?: Record<string, string>;
  }[];
  dimensiones?: Record<string, Record<string, string>>;
  dimensionUnits?: Record<string, Record<string, string>>;
  repuestos: Spare[];
  trabajos: string[];
  conclusiones: string[];
};
const layoutFields = [
  'formatDate',
  'formatCode',
  'cliente',
  'ot',
  'fecha',
  'atencion',
  'referencia',
  'guia',
  'descripcion',
  'modelo',
  'marca',
  'aplicacion',
  'serie',
  'parte',
  'horas',
  'maquinaDescripcion',
  'maquinaModelo',
  'maquinaMarca',
  'maquinaSerie',
  'maquinaReferencia',
  'horometro',
  'recepcionFoto',
  'recepcionComentario',
  'tipoCilindro',
  'numeroEtapas',
  'componentesEvaluados',
  'dimensiones',
  'dimensionUnits',
  'repuestos',
  'trabajos',
  'conclusiones',
] as const satisfies readonly (keyof LayoutInput)[];

export type ReportBlock = {
  key: string;
  label: string;
  lines: string[];
  y: number;
  fontSize: number;
  lineHeight: number;
  heading?: boolean;
};
export type ReportRow = Spare & {
  lines: string[][];
  y: number;
  height: number;
  continuation?: boolean;
};
export type DimensionTableRow = {
  key: string;
  label: string;
  value: string;
  unit: string;
  lines: string[][];
  y: number;
  height: number;
};
export type DimensionTable = {
  name: string;
  image: boolean;
  rows: DimensionTableRow[];
  imageSrc?: string;
  family?: DimensionFamily;
};
export const dimensionTableWidths = [285, 155, 78];
export type OriginalPage = {
  header: ReturnType<typeof reportHeader>;
  showArrival?: boolean;
  sections?: ('work' | 'conclusions')[];
  dimensionTable?: DimensionTable;
  id: string;
  title: string;
  kind: 'cover' | 'component' | 'dimensions' | 'spares' | 'work' | 'conclusions';
  componentId?: string;
  continuation: number;
  photos: PhotoItem[];
  photoRowHeight: number;
  blocks: ReportBlock[];
  rows: ReportRow[];
  payload: unknown;
  usedHeight: number;
  contentHeight: number;
  frameHeight: number;
};
export const spareTable = { x: 93, widths: [54, 163, 137, 54] };
export const reportPhotoGrid = {
  columns: 2,
  maxPerPage: 8,
  width: 250,
  height: 140,
  gapX: 28,
  gapY: 10,
  x: 33.6,
  y: 126,
  padding: 3,
} as const;
export function reportPhotoPosition(index: number) {
  return {
    x:
      reportPhotoGrid.x +
      (index % reportPhotoGrid.columns) * (reportPhotoGrid.width + reportPhotoGrid.gapX),
    y:
      reportPhotoGrid.y +
      Math.floor(index / reportPhotoGrid.columns) * (reportPhotoGrid.height + reportPhotoGrid.gapY),
  };
}
const HEIGHT = 618,
  LINE = 12;

// Source dimension readings are 8.04 pt. Keep that size instead of shrinking
// long values; their complete literal is paginated into a continuation.
export function dimensionCell(value: string, width: number) {
  const fontSize = 8.04;
  const points =
    Array.from(value).reduce(
      (n, c) =>
        n + (/[0-9]/.test(c) ? 0.56 : /[.,]/.test(c) ? 0.28 : c === '-' ? 0.34 : advance(c, 1)),
      0,
    ) * fontSize;
  const overflow = points > Math.max(0, width - 2);
  return { text: overflow ? '*' : value, fontSize, overflow };
}

// Conservative Arial advances, in the same point coordinates as the source.
// Preserve every character, including spaces/newlines; never truncate wording.
function advance(c: string, size: number) {
  return (
    size *
    (/[ilI.,'!:;| ]/.test(c)
      ? 0.29
      : /[MW@%]/.test(c)
        ? 0.94
        : /[A-ZÁÉÍÓÚÑ0-9]/.test(c)
          ? 0.68
          : 0.58)
  );
}
export function reportLines(text: string, width = 518, size = 10): string[] {
  if (!text) return [];
  const lines: string[] = [];
  let line = '',
    length = 0,
    lastSpace = -1;
  for (const c of text) {
    if (c === '\n') {
      lines.push(line + c);
      line = '';
      length = 0;
      lastSpace = -1;
      continue;
    }
    if (length + advance(c, size) > width && line) {
      if (lastSpace >= 0) {
        lines.push(line.slice(0, lastSpace + 1));
        line = line.slice(lastSpace + 1);
        length = Array.from(line).reduce((n, v) => n + advance(v, size), 0);
      } else {
        lines.push(line);
        line = '';
        length = 0;
      }
      lastSpace = line.lastIndexOf(' ');
    }
    line += c;
    length += advance(c, size);
    if (c === ' ') lastSpace = line.length - 1;
  }
  if (line) lines.push(line);
  return lines;
}
export function originalReportPages(input: LayoutInput): OriginalPage[] {
  // Detach only report fields. Runtime evaluations also carry galleries,
  // legacy photo maps and exports which do not belong to the composition.
  const r: LayoutInput = JSON.parse(
      JSON.stringify(Object.fromEntries(layoutFields.map((key) => [key, input[key]]))),
    ),
    pages: OriginalPage[] = [];
  const add = (
    kind: OriginalPage['kind'],
    title: string,
    payload: unknown,
    componentId?: string,
  ) => {
    const continuation = pages.filter(
      (p) =>
        (p.kind === kind || (kind === 'conclusions' && p.sections?.includes('conclusions'))) &&
        p.componentId === componentId &&
        !p.dimensionTable,
    ).length;
    const id = (componentId ? 'pieza:' + componentId : kind) + ':' + continuation;
    const p: OriginalPage = {
      header: reportHeader(r),
      id,
      kind,
      title,
      componentId,
      continuation,
      photos: [],
      photoRowHeight: 0,
      blocks: [],
      rows: [],
      payload,
      usedHeight: 0,
      contentHeight: HEIGHT,
      frameHeight: kind === 'component' ? 628 : 641.4,
    };
    pages.push(p);
    return p;
  };
  const text = (
    kind: OriginalPage['kind'],
    title: string,
    payload: unknown,
    key: string,
    label: string,
    value: string,
    page: OriginalPage,
    componentId?: string,
    keepTogether = true,
  ) => {
    const readable = key === 'comentario' || key === 'recomendacion',
      fontSize = readable ? 12 : 10,
      lineHeight = readable ? 16 : LINE;
    let lines = reportLines(value, 518, fontSize);
    if (!lines.length) lines = [''];
    let current = page,
      part = 0;
    if (
      keepTogether &&
      28 + lines.length * lineHeight <= HEIGHT &&
      current.usedHeight + 28 + lines.length * lineHeight > HEIGHT
    )
      current = add(kind, title, payload, componentId);
    while (lines.length) {
      let available = Math.floor((HEIGHT - current.usedHeight - 32) / lineHeight);
      if (available < 1) {
        current = add(kind, title, payload, componentId);
        available = Math.floor((HEIGHT - 32) / lineHeight);
      }
      const take = lines.splice(0, available);
      current.blocks.push({
        key,
        label: label + (part ? ' (continuación)' : ''),
        lines: take,
        y: current.usedHeight,
        fontSize,
        lineHeight,
      });
      current.usedHeight += 28 + take.length * lineHeight;
      part++;
    }
    return current;
  };
  const general = {
    formatCode: r.formatCode,
    formatDate: r.formatDate,
    cliente: r.cliente,
    ot: r.ot,
    fecha: r.fecha,
    atencion: r.atencion,
    referencia: r.referencia,
    guia: r.guia,
    descripcion: r.descripcion,
    modelo: r.modelo,
    marca: r.marca,
    aplicacion: r.aplicacion,
    serie: r.serie,
    parte: r.parte,
    horas: r.horas,
    maquinaDescripcion: r.maquinaDescripcion,
    maquinaModelo: r.maquinaModelo,
    maquinaMarca: r.maquinaMarca,
    maquinaSerie: r.maquinaSerie,
    maquinaReferencia: r.maquinaReferencia,
    horometro: r.horometro,
    recepcionFoto: r.recepcionFoto,
    recepcionComentario: r.recepcionComentario,
    tipoCilindro: r.tipoCilindro,
    numeroEtapas: r.numeroEtapas,
  };
  const showArrival = !!r.recepcionFoto?.dataUrl?.trim();
  const cover = add(
    'cover',
    showArrival ? 'Datos generales y llegada' : 'Datos generales',
    general,
  );
  cover.usedHeight = HEIGHT;
  cover.showArrival = showArrival;
  // Long cover values continue on another sheet instead of covering another field.
  let coverContinuation: OriginalPage | undefined;
  const generalLabels: Record<string, string> = {
    formatCode: 'Código del formato',
    formatDate: 'Fecha del formato',
    cliente: 'Cliente',
    ot: 'Orden de trabajo',
    fecha: 'Fecha del informe',
    atencion: 'Contacto',
    referencia: 'Referencia del cliente',
    guia: 'Guía de remisión',
    descripcion: 'Descripción del componente',
    modelo: 'Modelo del componente',
    marca: 'Marca del componente',
    aplicacion: 'Aplicación del componente',
    serie: 'Serie del componente',
    parte: 'Número de parte',
    horas: 'Horas de trabajo',
    maquinaDescripcion: 'Descripción de la máquina',
    maquinaModelo: 'Modelo de la máquina',
    maquinaMarca: 'Marca de la máquina',
    maquinaSerie: 'Serie de la máquina',
    maquinaReferencia: 'Referencia del cliente (equipo)',
    horometro: 'Horómetro',
    recepcionComentario: 'Comentario de llegada',
  };
  for (const [key, value] of Object.entries(general))
    if (
      key !== 'tipoCilindro' &&
      (key !== 'recepcionComentario' || showArrival) &&
      typeof value === 'string' &&
      reportLines(value, key === 'recepcionComentario' ? 450 : 170, 10.56).length > 1
    ) {
      coverContinuation ??= add('cover', 'Datos generales · continuación', general);
      coverContinuation = text(
        'cover',
        'Datos generales · continuación',
        general,
        key,
        generalLabels[key] || key,
        value,
        coverContinuation,
      );
    }
  for (const c of r.componentesEvaluados || []) {
    const title = [c.tipo, c.posicion].filter(Boolean).join(' · '),
      payload = c;
    let page = add('component', title, payload, c.id);
    for (let start = 0; start < c.fotos.length; start += reportPhotoGrid.maxPerPage) {
      if (start) page = add('component', title, payload, c.id);
      page.photos = c.fotos.slice(start, start + reportPhotoGrid.maxPerPage);
      page.photoRowHeight = reportPhotoGrid.height;
      page.usedHeight =
        Math.ceil(page.photos.length / reportPhotoGrid.columns) *
          (reportPhotoGrid.height + reportPhotoGrid.gapY) +
        6;
    }
    page = text(
      'component',
      title,
      payload,
      'comentario',
      'COMENTARIOS:',
      c.comentario || '',
      page,
      c.id,
    );
    page = text(
      'component',
      title,
      payload,
      'recomendacion',
      'RECOMENDACIONES:',
      c.recomendacion || '',
      page,
      c.id,
    );
    if (c.numeroParte)
      page = text(
        'component',
        title,
        payload,
        'numeroParte',
        'N° PARTE:',
        c.numeroParte,
        page,
        c.id,
      );
    for (const [key, value] of Object.entries(c.mediciones || {}))
      page = text('component', title, payload, 'medicion:' + key, key, value, page, c.id);
  }
  const dimensionPayload = { values: r.dimensiones || {}, units: r.dimensionUnits || {} };
  add('dimensions', 'Control dimensional', dimensionPayload).usedHeight = HEIGHT;
  // Multistage telescopic intermediate pieces (cuerpos intermedios y sobre-tapas / tapas de cuerpo por etapa)
  const isMultistage = r.tipoCilindro === multistageCylinder;
  const stages = Math.min(8, Math.max(2, Math.trunc(Number(r.numeroEtapas)) || 2));
  const capacity = isMultistage ? stages : 0;
  const allDimKeys = new Set([
    ...Object.keys(r.dimensiones || {}),
    ...Object.keys(r.dimensionUnits || {}),
  ]);

  const stagePieces: { name: string; family: DimensionFamily; imageSrc: string }[] = [];
  if (isMultistage) {
    const compTypes = (r.componentesEvaluados || []).map((c) => ({
      tipo: (c.tipo || '').toLowerCase(),
      pos: c.posicion || '',
      stage: (c.posicion || '').match(/\d+/)?.[0] || '1',
    }));

    for (let k = 1; k <= capacity; k++) {
      const kStr = String(k);
      // 1. Cuerpo intermedio (etapas intermedias < stages)
      if (k < stages) {
        let cuerpoName = Array.from(allDimKeys).find(
          (key) =>
            /cuerpo\s*intermedio/i.test(key) &&
            (key.includes(`Etapa ${k}`) || (k === 1 && !key.match(/\d+/)) || key.endsWith(` ${k}`)),
        );
        if (!cuerpoName) {
          const foundInComp = compTypes.find(
            (c) => c.tipo.includes('cuerpo intermedio') && c.stage === kStr,
          );
          if (foundInComp) {
            cuerpoName = `Cuerpo intermedio ${k} - Etapa ${k}`;
          } else if (k <= intermediateControls(r).names.length) {
            cuerpoName = intermediateControls(r).names[k - 1];
          }
        }
        if (cuerpoName) {
          stagePieces.push({
            name: cuerpoName,
            family: 'intermedio',
            imageSrc: '/control-dim/CUERPO INTERMEDIO.png',
          });
        }
      }

      // 2. Tapa principal de etapa intermedia
      let tapaPrincipalName = Array.from(allDimKeys).find(
        (key) =>
          /tapa\s*principal\s*\d+/i.test(key) &&
          (key.includes(`Etapa ${k}`) || key.endsWith(` ${k}`)),
      );
      if (!tapaPrincipalName) {
        const foundInComp = compTypes.find(
          (c) =>
            c.tipo.includes(`tapa principal ${k}`) ||
            (c.tipo.includes('tapa principal') && c.stage === kStr && c.tipo !== 'tapa principal'),
        );
        if (foundInComp) {
          tapaPrincipalName = `Tapa principal ${k} - Etapa ${k}`;
        }
      }
      if (tapaPrincipalName) {
        stagePieces.push({
          name: tapaPrincipalName,
          family: 'tapa',
          imageSrc: '/control-dim/TAPA PRINCIPAL.png',
        });
      }

      // 3. Sobre-tapa / Porta-Tapa / Tapa de cuerpo
      let tapaName = Array.from(allDimKeys).find(
        (key) =>
          (/tapa\s*de\s*cuerpo/i.test(key) ||
            /sobre\s*[- ]?tapa/i.test(key) ||
            /sobretapa/i.test(key) ||
            /porta\s*[- ]?tapa/i.test(key)) &&
          (key.includes(`Etapa ${k}`) || key.endsWith(` ${k}`)),
      );
      if (!tapaName) {
        const foundInComp = compTypes.find(
          (c) =>
            (c.tipo.includes('tapa de cuerpo') ||
              c.tipo.includes('sobre tapa') ||
              c.tipo.includes('sobretapa') ||
              c.tipo.includes('sobre-tapa') ||
              c.tipo.includes('porta-tapa')) &&
            c.stage === kStr,
        );
        if (foundInComp) {
          tapaName = foundInComp.tipo.includes('tapa de cuerpo')
            ? `Tapa de cuerpo ${k} - Etapa ${k}`
            : `Sobre-tapa / Porta-Tapa ${k} - Etapa ${k}`;
        }
      }
      if (tapaName) {
        stagePieces.push({
          name: tapaName,
          family: 'tapa',
          imageSrc: '/control-dim/SOBRE TAPA.png',
        });
      }
    }
  }

  const standalonePieceDefs = [
    {
      match: (name: string) => /tapa\s*posterior|tapa\s*trasera|tapa\s*de\s*fondo/i.test(name),
      defaultName: 'Tapa posterior',
      family: 'tapa' as DimensionFamily,
      imageSrc: '/control-dim/TAPA POSTERIOR.png',
    },
    {
      match: (name: string) => /brida\s*roscada/i.test(name),
      defaultName: 'Brida roscada',
      family: 'tapa' as DimensionFamily,
      imageSrc: '/control-dim/BRIDA ROSCADA.png',
    },
    {
      match: (name: string) =>
        !isMultistage &&
        /sobre\s*[- ]?tapa|sobretapa|porta\s*[- ]?tapa|tapa\s*de\s*cuerpo/i.test(name),
      defaultName: 'Sobre-tapa / Porta-Tapa',
      family: 'tapa' as DimensionFamily,
      imageSrc: '/control-dim/SOBRE TAPA.png',
    },
  ];

  for (const def of standalonePieceDefs) {
    const foundInDims = Array.from(allDimKeys).find((k) => def.match(k));
    const foundInComp = (r.componentesEvaluados || []).find((c) => def.match(c.tipo || ''));
    if (foundInDims || foundInComp) {
      const pieceName = foundInDims || (foundInComp ? foundInComp.tipo : def.defaultName);
      if (!stagePieces.some((p) => p.name === pieceName)) {
        stagePieces.push({
          name: pieceName,
          family: def.family,
          imageSrc: def.imageSrc,
        });
      }
    }
  }

  for (const piece of stagePieces) {
    const values = r.dimensiones?.[piece.name] || {},
      units = r.dimensionUnits?.[piece.name] || {};
    let part = 0;
    const start = (image: boolean) => {
      const page = add('dimensions', piece.name, { name: piece.name, values, units });
      page.id = 'dimensions:' + piece.name + ':' + part;
      page.continuation = part++;
      page.dimensionTable = {
        name: piece.name,
        image,
        imageSrc: piece.imageSrc,
        family: piece.family,
        rows: [],
      };
      page.usedHeight = image ? 220 : 48;
      return page;
    };
    let page = start(true);
    for (const reading of dimensionGroups(piece.family, values, units).flatMap(
      (group) => group.readings,
    )) {
      const label =
        reading.key.length <= 2
          ? reading.label
          : (reading.symbol ? reading.symbol + ' ' : '') + reading.name;
      const cells = [label, reading.value, reading.unit].map((v, i) =>
        reportLines(v, dimensionTableWidths[i] - 12, 11),
      );
      let remaining = Math.max(1, ...cells.map((lines) => lines.length)),
        offset = 0;
      if (remaining * 15 + 10 <= HEIGHT - 48 && page.usedHeight + remaining * 15 + 10 > HEIGHT)
        page = start(false);
      while (remaining) {
        if (page.usedHeight + 25 > HEIGHT) page = start(false);
        const count = Math.min(remaining, Math.floor((HEIGHT - page.usedHeight - 10) / 15)),
          height = count * 15 + 10;
        page.dimensionTable!.rows.push({
          key: reading.key,
          label,
          value: reading.value,
          unit: reading.unit,
          lines: cells.map((lines) => lines.slice(offset, offset + count)),
          y: page.usedHeight,
          height,
        });
        page.usedHeight += height;
        remaining -= count;
        offset += count;
      }
    }
  }
  let spares = add('spares', 'Listado de repuestos', r.repuestos || []);
  spares.usedHeight = 20;
  for (const row of r.repuestos || []) {
    const cells = [String(row.item), row.descripcion, row.np, row.cantidad].map((v, i) =>
      reportLines(v, spareTable.widths[i] - 8, 10),
    );
    let remaining = Math.max(1, ...cells.map((c) => c.length)),
      offset = 0;
    if (remaining * LINE + 8 <= HEIGHT - 20 && spares.usedHeight + remaining * LINE + 8 > HEIGHT) {
      spares = add('spares', 'Listado de repuestos', r.repuestos || []);
      spares.usedHeight = 20;
    }
    while (remaining) {
      let count = Math.floor((HEIGHT - spares.usedHeight - 8) / LINE);
      if (count < 1) {
        spares = add('spares', 'Listado de repuestos', r.repuestos || []);
        spares.usedHeight = 20;
        count = Math.floor((HEIGHT - 28) / LINE);
      }
      count = Math.min(count, remaining);
      const height = count * LINE + 8;
      spares.rows.push({
        ...row,
        lines: cells.map((c) => c.slice(offset, offset + count)),
        y: spares.usedHeight,
        height,
        continuation: offset > 0,
      });
      spares.usedHeight += height;
      remaining -= count;
      offset += count;
    }
  }
  let work = add('work', 'Maquinado y recuperaciones', r.trabajos || []);
  for (const [i, value] of (r.trabajos || []).entries())
    work = text('work', 'Maquinado y recuperaciones', r.trabajos, String(i), '•', value, work);
  const conclusionValues = (r.conclusiones || []).filter((value) => value.trim());
  if (conclusionValues.length) {
    const share =
      pages.filter((page) => page.kind === 'work').length === 1 && work.usedHeight <= HEIGHT / 2;
    let conclusions: OriginalPage;
    if (share) {
      conclusions = work;
      work.sections = ['work', 'conclusions'];
      work.title = 'Maquinado y recuperaciones · Conclusiones';
      work.payload = { work: r.trabajos || [], conclusions: r.conclusiones || [] };
      work.blocks.push({
        key: 'closing-heading',
        label: '9. CONCLUSIONES',
        lines: [],
        y: work.usedHeight + 12,
        fontSize: 10.56,
        lineHeight: LINE,
        heading: true,
      });
      work.usedHeight += 40;
    } else conclusions = add('conclusions', 'Conclusiones', r.conclusiones || []);
    for (const [i, value] of conclusionValues.entries())
      conclusions = text(
        'conclusions',
        'Conclusiones',
        r.conclusiones,
        'conclusions:' + i,
        '•',
        value,
        conclusions,
        undefined,
        !share,
      );
  }
  for (const page of pages)
    if (page.kind === 'spares')
      page.frameHeight = Math.min(641.4, Math.max(70, page.usedHeight + 27.7));
  return pages;
}

export const reportReviewPayload = (page: OriginalPage) => ({
  content: page.payload,
  header: page.header,
});
