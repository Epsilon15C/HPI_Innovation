import PizZip from 'pizzip';
import type { Evaluation, PhotoItem, ComponenteEvaluado } from '../types/hpi';
import { wordDimensionsXml, wordDimensionBlocks } from '../../../shared/word-dimensions';
import { reportHeader, sourceReportHeader } from '../../../shared/report-header';
import { wordReportPlan } from '../../../shared/word-report';
import { photoDisplayRotation } from '../../../shared/photo-presentation';
const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main',
  REL = 'http://schemas.openxmlformats.org/package/2006/relationships';
const esc = (v: unknown) =>
  String(v ?? '')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
const p = (text: string, bold = false, size = 24) =>
  text
    .split('\n')
    .map(
      (line) =>
        `<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="${size <= 20 ? 240 : 320}" w:lineRule="auto"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="${size}"/>${bold ? '<w:b/>' : ''}</w:rPr><w:t xml:space="preserve">${esc(line)}</w:t></w:r></w:p>`,
    )
    .join('');
const cell = (xml: string, width = 5200) =>
  `<w:tc><w:tcPr><w:tcW w:w="${width}" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>${xml || '<w:p/>'}</w:tc>`;
const row = (cells: string[]) => `<w:tr><w:trPr><w:cantSplit/></w:trPr>${cells.join('')}</w:tr>`;
const table = (rows: string[], border = true) =>
  `<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/><w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map((k) => `<w:${k} w:val="${border ? 'single' : 'nil'}" w:sz="4" w:color="7B9298"/>`).join('')}</w:tblBorders><w:tblCellMar><w:top w:w="25" w:type="dxa"/><w:bottom w:w="25" w:type="dxa"/></w:tblCellMar></w:tblPr>${rows.join('')}</w:tbl><w:p><w:pPr><w:spacing w:after="0" w:line="40" w:lineRule="exact"/></w:pPr></w:p>`;
const drawing = (id: number, rid: string, cx: number, cy: number, label = 'Fotografía') =>
  `<w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="0" w:after="0"/></w:pPr><w:r><w:drawing><wp:inline xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${id}" name="${label} ${id}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${id}" name="${label} ${id}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;

const formatDim = (v: unknown, u?: string) => {
  if (!v && v !== '0') return '';
  const val = String(v).trim();
  if (!val) return '';
  if (/^[-–—]+$/.test(val) || /^(?:n\/?a|\.)$/i.test(val)) return val;
  const unit = u?.trim();
  if (!unit) return val;
  if (/pulg|inch|\bin\b|^"$/i.test(unit)) return `${val}"`;
  return `${val} ${unit}`;
};

export async function generateHpiDocxClient(
  report: Evaluation,
  templateUrl = '/HPI-OP-F004_plantilla_oficial.docx',
): Promise<Blob> {
  const response = await fetch(templateUrl);
  if (!response.ok) throw new Error('No se pudo cargar la plantilla Word');
  const zip = new PizZip(await response.arrayBuffer()),
    parser = new DOMParser(),
    serialize = new XMLSerializer();
  const doc = parser.parseFromString(
      zip.file('word/document.xml')?.asText() || '',
      'application/xml',
    ),
    body = doc.getElementsByTagNameNS(W, 'body')[0];
  if (!body || doc.querySelector('parsererror')) throw new Error('Plantilla Word inválida');
  const sections = body.getElementsByTagNameNS(W, 'sectPr'),
    section = sections[sections.length - 1]?.cloneNode(true) as Element | undefined;
  if (!section) throw new Error('La plantilla no define página');
  const header = reportHeader(report);
  for (const name of Object.keys(zip.files).filter((name) => /^word\/header\d*\.xml$/.test(name))) {
    const xml = parser.parseFromString(zip.file(name)!.asText(), 'application/xml');
    for (const cell of Array.from(xml.getElementsByTagNameNS(W, 'tc'))) {
      const runs = Array.from(cell.getElementsByTagNameNS(W, 't')),
        text = runs
          .map((run) => run.textContent || '')
          .join('')
          .trim();
      const value =
        text === sourceReportHeader.code
          ? header.code
          : text === sourceReportHeader.date.split('-').reverse().join('/')
            ? header.dateText
            : undefined;
      if (value !== undefined && runs.length) {
        runs[0].textContent = value;
        for (const run of runs.slice(1)) run.textContent = '';
      }
    }
    zip.file(name, serialize.serializeToString(xml));
  }
  const sourceTables = Array.from(body.children).filter((el) => el.localName === 'tbl');

  const margins = section.getElementsByTagNameNS(W, 'pgMar')[0];
  if (margins)
    for (const [key, value] of Object.entries({
      top: '1300',
      bottom: '1300',
      left: '500',
      right: '500',
    }))
      margins.setAttributeNS(W, 'w:' + key, value);
  const rels = parser.parseFromString(
      zip.file('word/_rels/document.xml.rels')?.asText() || '',
      'application/xml',
    ),
    types = parser.parseFromString(
      zip.file('[Content_Types].xml')?.asText() || '',
      'application/xml',
    );
  if (
    !Array.from(types.documentElement.children).some((e) => e.getAttribute('Extension') === 'png')
  ) {
    const ext = types.createElementNS(types.documentElement.namespaceURI, 'Default');
    ext.setAttribute('Extension', 'png');
    ext.setAttribute('ContentType', 'image/png');
    types.documentElement.appendChild(ext);
  }
  let next = 1000;
  const photo = async (item: PhotoItem, maxWidth = 244, maxHeight = 134) => {
    const url = new URL(item.dataUrl, location.origin);
    if (
      !item.dataUrl.startsWith('data:image/') &&
      (url.origin !== location.origin || !url.pathname.startsWith('/api/local/'))
    )
      throw new Error('Fotografía fuera del informe local');
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('No se pudo preparar ' + item.nombre));
      img.src = item.dataUrl;
    });
    const angle = photoDisplayRotation({
        ...item,
        naturalWidth: item.naturalWidth || image.naturalWidth,
        naturalHeight: item.naturalHeight || image.naturalHeight,
      }),
      swap = angle % 180 !== 0,
      canvas = document.createElement('canvas');
    canvas.width = swap ? image.naturalHeight : image.naturalWidth;
    canvas.height = swap ? image.naturalWidth : image.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('No se pudo preparar la imagen');
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((angle * Math.PI) / 180);
    ctx.drawImage(image, -image.naturalWidth / 2, -image.naturalHeight / 2);
    const id = ++next,
      rid = 'hpiPhoto' + id,
      name = 'hpi-photo-' + id + '.png',
      scale = Math.min(maxWidth / canvas.width, maxHeight / canvas.height);
    zip.file('word/media/' + name, canvas.toDataURL('image/png').split(',')[1], { base64: true });
    const rel = rels.createElementNS(REL, 'Relationship');
    rel.setAttribute('Id', rid);
    rel.setAttribute(
      'Type',
      'http://schemas.openxmlformats.org/officeDocument/2006/relationships/image',
    );
    rel.setAttribute('Target', 'media/' + name);
    rels.documentElement.appendChild(rel);
    const xml = drawing(
      id,
      rid,
      Math.round(canvas.width * scale * 12700),
      Math.round(canvas.height * scale * 12700),
      item.id.startsWith('diagram-') ? 'Esquema' : 'Fotografía',
    );
    canvas.width = 1;
    canvas.height = 1;
    return xml;
  };

  const cover = async () => {
    const coverElements = Array.from(body.children)
      .slice(0, 13)
      .map((el) => el.cloneNode(true) as Element);
    const tables = coverElements.filter((el) => el.localName === 'tbl');
    if (tables.length < 5)
      throw new Error('La plantilla no contiene las tablas de cabecera y recepción');

    const set = (targetTable: Element, rowIndex: number, col: number, value: unknown) => {
      const rows = Array.from(targetTable.children).filter((el) => el.localName === 'tr');
      const cells = Array.from(rows[rowIndex]?.children || []).filter(
        (el) => el.localName === 'tc',
      );
      const target = cells[col];
      if (!target) throw new Error('La estructura de la plantilla cambió');
      for (const node of Array.from(target.children)) if (node.localName !== 'tcPr') node.remove();
      const paragraph = parser.parseFromString(
        `<w:body xmlns:w="${W}">${p(String(value ?? ''), false, 20)}</w:body>`,
        'application/xml',
      );
      for (const node of Array.from(paragraph.documentElement.childNodes))
        target.appendChild(doc.importNode(node, true));
    };

    // Table 0: 1. DATOS GENERALES
    [
      [1, 1, report.cliente],
      [1, 3, report.ot],
      [2, 1, report.atencion],
      [2, 3, report.fecha.split('-').reverse().join('/')],
      [3, 1, report.referencia],
      [3, 3, report.guia],
    ].forEach(([r, c, v]) => set(tables[0], Number(r), Number(c), v));
    // Conservar firmas (drawings) y nombres/cargos originales de la plantilla en filas 4, 5 y 6

    // Table 1: 2. DATOS DEL COMPONENTE
    [
      [1, 1, report.descripcion],
      [1, 3, report.marca],
      [2, 1, report.modelo],
      [2, 3, report.serie],
      [3, 1, report.parte],
      [3, 3, report.horas],
      [4, 1, report.aplicacion],
    ].forEach(([r, c, v]) => set(tables[1], Number(r), Number(c), v));

    // Table 2: 3. DATOS DE LA MAQUINA
    [
      [1, 1, report.maquinaDescripcion],
      [1, 3, report.maquinaMarca],
      [2, 1, report.maquinaModelo || report.modelo],
      [2, 3, report.maquinaSerie || report.serie],
      [3, 1, report.maquinaReferencia || report.referencia],
      [3, 3, report.horometro],
    ].forEach(([r, c, v]) => set(tables[2], Number(r), Number(c), v));

    // Table 3 (tables[3]) es el banner de título '4. RECEPCION' (conservado intacto)
    // Los párrafos de separación entre Table 3 y Table 4 se conservan en coverElements

    // Table 4 (tables[4]) es el marco de fotografía de recepción
    if (report.recepcionFoto?.dataUrl?.trim()) {
      const cellEl = tables[4].getElementsByTagNameNS(W, 'tc')[0];
      if (cellEl) {
        for (const node of Array.from(cellEl.childNodes))
          if (node.nodeType === 1 && (node as Element).localName !== 'tcPr')
            node.parentNode?.removeChild(node);
        const photoXml = await photo(report.recepcionFoto, 420, 230);
        const parsed = parser.parseFromString(
          `<w:body xmlns:w="${W}" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">${photoXml}</w:body>`,
          'application/xml',
        );
        for (const node of Array.from(parsed.documentElement.childNodes))
          cellEl.appendChild(doc.importNode(node, true));
      }
    }

    // coverElements[12] ya es el párrafo original con "Componente ingresa a instalaciones de HPI." con sus espaciados
    return coverElements.map((el) => serialize.serializeToString(el)).join('');
  };

  const buildComponentTable = async (comp: ComponenteEvaluado, photos: PhotoItem[]) => {
    let baseTbl = sourceTables[6];
    const tipo = (comp?.tipo || '').toLowerCase();
    if (/v[aá]stago/i.test(tipo) && sourceTables[7]) baseTbl = sourceTables[7];
    else if (/tapa\s*principal/i.test(tipo) && sourceTables[8]) baseTbl = sourceTables[8];
    else if (/pist[oó]n/i.test(tipo) && sourceTables[9]) baseTbl = sourceTables[9];
    else if (/sellos/i.test(tipo) && sourceTables[10]) baseTbl = sourceTables[10];

    const tbl = baseTbl.cloneNode(true) as Element;
    const rows = Array.from(tbl.children).filter((el) => el.localName === 'tr');
    if (rows.length < 3) return serialize.serializeToString(tbl);

    // Row 0: Title
    const titleTc = Array.from(rows[0].children).filter((el) => el.localName === 'tc')[0];
    if (titleTc) {
      let titleStr = '';
      if (/camisa|cilindro/i.test(tipo)) titleStr = 'CILINDRO :';
      else if (/v[aá]stago/i.test(tipo)) titleStr = 'VÁSTAGO :';
      else if (/tapa\s*principal/i.test(tipo))
        titleStr = `TAPA PRINCIPAL${comp.numeroParte ? ' N/P: ' + comp.numeroParte : ' :'}`;
      else if (/pist[oó]n/i.test(tipo))
        titleStr = `PISTÓN${comp.numeroParte ? ' N/P: ' + comp.numeroParte : ' :'}`;
      else if (/sellos/i.test(tipo)) titleStr = 'SELLOS Y REPUESTOS :';
      else
        titleStr = `${(comp.tipo || '').toUpperCase()}${comp.posicion ? ' (' + comp.posicion + ')' : ''}${comp.numeroParte ? ' N/P: ' + comp.numeroParte : ' :'}`;

      for (const node of Array.from(titleTc.childNodes))
        if (node.nodeType === 1 && (node as Element).localName !== 'tcPr')
          node.parentNode?.removeChild(node);
      const titleP = parser.parseFromString(
        `<w:body xmlns:w="${W}"><w:p><w:pPr><w:spacing w:before="40" w:after="40"/><w:ind w:left="200"/><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:b/><w:color w:val="FFFFFF"/><w:sz w:val="20"/></w:rPr></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:b/><w:color w:val="FFFFFF"/><w:sz w:val="20"/></w:rPr><w:t xml:space="preserve">${esc(titleStr)}</w:t></w:r></w:p></w:body>`,
        'application/xml',
      );
      for (const node of Array.from(titleP.documentElement.childNodes))
        titleTc.appendChild(doc.importNode(node, true));
    }

    // Row 1: Photos (cells 0 and 1)
    const photoCells = Array.from(rows[1].children).filter((el) => el.localName === 'tc');
    const setPhotoCell = async (tc: Element | undefined, photoItem?: PhotoItem) => {
      if (!tc) return;
      for (const node of Array.from(tc.childNodes))
        if (node.nodeType === 1 && (node as Element).localName !== 'tcPr')
          node.parentNode?.removeChild(node);
      if (photoItem) {
        const photoXml = await photo(photoItem, 244, 134);
        const parsed = parser.parseFromString(
          `<w:body xmlns:w="${W}" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">${photoXml}</w:body>`,
          'application/xml',
        );
        for (const node of Array.from(parsed.documentElement.childNodes))
          tc.appendChild(doc.importNode(node, true));
      } else {
        const emptyP = parser.parseFromString(
          `<w:body xmlns:w="${W}"><w:p><w:pPr><w:spacing w:before="40" w:after="40"/><w:jc w:val="center"/></w:pPr></w:p></w:body>`,
          'application/xml',
        );
        for (const node of Array.from(emptyP.documentElement.childNodes))
          tc.appendChild(doc.importNode(node, true));
      }
    };
    await setPhotoCell(photoCells[0], photos[0]);
    await setPhotoCell(photoCells[1], photos[1]);

    if (photos.length > 2) {
      for (let pi = 2; pi < photos.length; pi += 2) {
        const extraRow = rows[1].cloneNode(true) as Element;
        const extraCells = Array.from(extraRow.children).filter((el) => el.localName === 'tc');
        await setPhotoCell(extraCells[0], photos[pi]);
        await setPhotoCell(extraCells[1], photos[pi + 1]);
        tbl.insertBefore(extraRow, rows[2]);
      }
    }

    // Row 2: Comments & Recommendations
    const textTc = Array.from(rows[2].children).filter((el) => el.localName === 'tc')[0];
    if (textTc) {
      for (const node of Array.from(textTc.childNodes))
        if (node.nodeType === 1 && (node as Element).localName !== 'tcPr')
          node.parentNode?.removeChild(node);
      const commentLines = (comp.comentario || '')
        .split('\n')
        .map((l: string) => l.trim())
        .filter(Boolean);
      const recLines = (comp.recomendacion || '')
        .split('\n')
        .map((l: string) => l.trim())
        .filter(Boolean);

      let textXml = `<w:body xmlns:w="${W}">`;
      textXml += `<w:p><w:pPr><w:spacing w:before="60" w:after="20"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:b/><w:sz w:val="20"/></w:rPr><w:t>COMENTARIOS:</w:t></w:r></w:p>`;
      if (commentLines.length) {
        for (const line of commentLines) {
          textXml += `<w:p><w:pPr><w:spacing w:before="0" w:after="30"/><w:ind w:left="360"/><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="20"/></w:rPr></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="20"/></w:rPr><w:t xml:space="preserve">• ${esc(line)}</w:t></w:r></w:p>`;
        }
      } else {
        textXml += `<w:p><w:pPr><w:spacing w:before="0" w:after="30"/><w:ind w:left="360"/><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="20"/></w:rPr></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="20"/></w:rPr><w:t>•</w:t></w:r></w:p>`;
      }
      textXml += `<w:p><w:pPr><w:spacing w:before="60" w:after="20"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:b/><w:sz w:val="20"/></w:rPr><w:t>RECOMENDACIONES:</w:t></w:r></w:p>`;
      if (recLines.length) {
        for (const line of recLines) {
          textXml += `<w:p><w:pPr><w:spacing w:before="0" w:after="30"/><w:ind w:left="360"/><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="20"/></w:rPr></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="20"/></w:rPr><w:t xml:space="preserve">• ${esc(line)}</w:t></w:r></w:p>`;
        }
      } else {
        textXml += `<w:p><w:pPr><w:spacing w:before="0" w:after="30"/><w:ind w:left="360"/><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="20"/></w:rPr></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="20"/></w:rPr><w:t>•</w:t></w:r></w:p>`;
      }
      textXml += `</w:body>`;

      const parsedText = parser.parseFromString(textXml, 'application/xml');
      for (const node of Array.from(parsedText.documentElement.childNodes))
        textTc.appendChild(doc.importNode(node, true));
    }

    return serialize.serializeToString(tbl);
  };

  const populateTemplateDimensions = () => {
    if (!sourceTables[11]) return null;
    const t11 = sourceTables[11].cloneNode(true) as Element;
    const rows11 = Array.from(t11.children).filter((el) => el.localName === 'tr');
    if (rows11.length < 7) return null;

    const dimVal = (compPattern: RegExp | string, keyPattern: RegExp | string) => {
      const compKey =
        typeof compPattern === 'string'
          ? Object.keys(report.dimensiones || {}).find(
              (k) => k.toLowerCase() === compPattern.toLowerCase(),
            )
          : Object.keys(report.dimensiones || {}).find((k) => compPattern.test(k));
      if (!compKey) return '';
      const dims = report.dimensiones?.[compKey] || {},
        units = report.dimensionUnits?.[compKey] || {};
      const foundKey =
        typeof keyPattern === 'string'
          ? Object.keys(dims).find((k) => k.toLowerCase() === keyPattern.toLowerCase())
          : Object.keys(dims).find((k) => keyPattern.test(k));
      if (!foundKey) return '';
      return formatDim(dims[foundKey], units[foundKey]);
    };

    const setCellVal = (tc: Element | undefined, val: string, size = 16) => {
      if (!tc) return;
      for (const node of Array.from(tc.childNodes))
        if (node.nodeType === 1 && (node as Element).localName !== 'tcPr')
          node.parentNode?.removeChild(node);
      const para = parser.parseFromString(
        `<w:body xmlns:w="${W}">${p(val, false, size)}</w:body>`,
        'application/xml',
      );
      for (const node of Array.from(para.documentElement.childNodes))
        tc.appendChild(doc.importNode(node, true));
    };

    const getTblRows = (tbl: Element) =>
      Array.from(tbl.children).filter((el) => el.localName === 'tr');
    const getRowCells = (tr: Element) =>
      Array.from(tr.children).filter((el) => el.localName === 'tc');
    const getNestedTbls = (el: Element) => Array.from(el.getElementsByTagNameNS(W, 'tbl'));

    // 1. CAMISA (Row 1, nested table 0)
    const camTbl = getNestedTbls(rows11[1])[0];
    if (camTbl) {
      const r = getTblRows(camTbl);
      if (r.length >= 9) {
        setCellVal(getRowCells(r[1])[4], dimVal(/^camisa/i, /^F$/i));
        setCellVal(getRowCells(r[2])[4], dimVal(/^camisa/i, /^G$/i));
        setCellVal(getRowCells(r[3])[4], dimVal(/^camisa/i, /^H$/i));
        setCellVal(getRowCells(r[4])[4], dimVal(/^camisa/i, /^I$/i));
        setCellVal(getRowCells(r[5])[4], dimVal(/^camisa/i, /^D$/i));
        setCellVal(getRowCells(r[6])[4], dimVal(/^camisa/i, /^E$/i));
        setCellVal(getRowCells(r[7])[2], dimVal(/^camisa/i, /^A1$/i));
        setCellVal(getRowCells(r[7])[4], dimVal(/^camisa/i, /^A2$/i));
        setCellVal(getRowCells(r[7])[6], dimVal(/^camisa/i, /^A3$/i));
        setCellVal(getRowCells(r[7])[8], dimVal(/^camisa/i, /^A4$/i));
        setCellVal(getRowCells(r[8])[2], dimVal(/^camisa/i, /^B1$/i));
        setCellVal(getRowCells(r[8])[4], dimVal(/^camisa/i, /^B2$/i));
        setCellVal(getRowCells(r[8])[6], dimVal(/^camisa/i, /^C$/i));
        setCellVal(getRowCells(r[8])[8], dimVal(/^camisa/i, /flexi[oó]n/i));
      }
    }

    // 2. VASTAGO (Row 2, nested table 0)
    const vastTbl = getNestedTbls(rows11[2])[0];
    if (vastTbl) {
      const r = getTblRows(vastTbl);
      if (r.length >= 10) {
        setCellVal(getRowCells(r[1])[4], dimVal(/^v[aá]stago/i, /^F$/i));
        setCellVal(getRowCells(r[2])[4], dimVal(/^v[aá]stago/i, /^G$/i));
        setCellVal(getRowCells(r[3])[4], dimVal(/^v[aá]stago/i, /^H$/i));
        setCellVal(getRowCells(r[4])[4], dimVal(/^v[aá]stago/i, /^I$/i));
        setCellVal(getRowCells(r[5])[3], dimVal(/^v[aá]stago/i, /flexi[oó]n/i));
        setCellVal(getRowCells(r[6])[3], dimVal(/^v[aá]stago/i, /cromo|espesor/i));
        setCellVal(getRowCells(r[7])[2], dimVal(/^v[aá]stago/i, /^A1$/i));
        setCellVal(getRowCells(r[7])[4], dimVal(/^v[aá]stago/i, /^A2$/i));
        setCellVal(getRowCells(r[7])[6], dimVal(/^v[aá]stago/i, /^A3$/i));
        setCellVal(getRowCells(r[7])[8], dimVal(/^v[aá]stago/i, /^A4$/i));
        setCellVal(getRowCells(r[8])[2], dimVal(/^v[aá]stago/i, /^B1$/i));
        setCellVal(getRowCells(r[8])[4], dimVal(/^v[aá]stago/i, /^B2$/i));
        setCellVal(getRowCells(r[8])[6], dimVal(/^v[aá]stago/i, /^C$/i));
        setCellVal(getRowCells(r[8])[8], dimVal(/^v[aá]stago/i, /dureza/i));
        setCellVal(getRowCells(r[9])[2], dimVal(/^v[aá]stago/i, /^D$/i));
        setCellVal(getRowCells(r[9])[5], dimVal(/^v[aá]stago/i, /^E$/i));
      }
    }

    // 3. CUERPO INTERMEDIO (Row 3, nested table 0)
    const cuerpoKeys = Object.keys(report.dimensiones || {}).filter((k) =>
      /cuerpo\s*intermedio/i.test(k),
    );
    const hasSeparateCuerpo = wordReportPlan(report).some(
      (p) => p.dimensionTable && /cuerpo\s*intermedio/i.test(p.dimensionTable.name),
    );
    const hasCuerpo = (report.componentesEvaluados || []).some((c) =>
      /cuerpo\s*intermedio/i.test(c.tipo || ''),
    );
    if (!hasCuerpo || hasSeparateCuerpo) {
      rows11[3].parentNode?.removeChild(rows11[3]);
    } else {
      const cKey = cuerpoKeys[0] || 'Cuerpo intermedio';
      const ciTbl = getNestedTbls(rows11[3])[0];
      if (ciTbl) {
        const r = getTblRows(ciTbl);
        if (r.length >= 6) {
          setCellVal(getRowCells(r[1])[3], dimVal(cKey, /^A$/i));
          setCellVal(getRowCells(r[2])[3], dimVal(cKey, /^B$/i));
          setCellVal(getRowCells(r[3])[3], dimVal(cKey, /^C$/i));
          setCellVal(getRowCells(r[4])[3], dimVal(cKey, /^D$/i));
          setCellVal(getRowCells(r[5])[3], dimVal(cKey, /^E$/i));
          setCellVal(
            getRowCells(r[1])[5],
            dimVal(cKey, /pesta[ñn]a|apoyo|di[aá]metro\s*de\s*sellado/i),
          );
          setCellVal(getRowCells(r[2])[5], dimVal(cKey, /sellado\s*para\s*tapa|sellado\s*tapa/i));
          setCellVal(getRowCells(r[3])[5], dimVal(cKey, /cromo|espesor/i));
          setCellVal(getRowCells(r[4])[5], dimVal(cKey, /flexi[oó]n/i));
          setCellVal(getRowCells(r[5])[5], dimVal(cKey, /dureza/i));
        }
      }
    }

    // 4. TAPA PRINCIPAL (Row 4, Nested 0) & PISTON (Row 4, Nested 1)
    const hasTapa =
      (report.componentesEvaluados || []).length === 0 ||
      (report.componentesEvaluados || []).some((c) =>
        /tapa\s*principal|tapa\s*delantera|^tapa$/i.test(c.tipo || ''),
      );
    const tpTbl = getNestedTbls(getRowCells(rows11[4])[0])[0];
    if (!hasTapa) {
      const cell0 = getRowCells(rows11[4])[0];
      if (cell0)
        for (const node of Array.from(cell0.childNodes))
          if (node.nodeType === 1 && (node as Element).localName !== 'tcPr')
            node.parentNode?.removeChild(node);
    } else if (tpTbl) {
      const r = getTblRows(tpTbl);
      if (r.length >= 7) {
        setCellVal(getRowCells(r[2])[2], dimVal(/^tapa\s*principal/i, /^A$/i));
        setCellVal(getRowCells(r[3])[2], dimVal(/^tapa\s*principal/i, /^B$/i));
        setCellVal(getRowCells(r[4])[2], dimVal(/^tapa\s*principal/i, /^C$/i));
        setCellVal(getRowCells(r[5])[2], dimVal(/^tapa\s*principal/i, /^D$/i));
        setCellVal(getRowCells(r[6])[1], dimVal(/^tapa\s*principal/i, /luz/i));
      }
    }

    const hasPiston =
      (report.componentesEvaluados || []).length === 0 ||
      (report.componentesEvaluados || []).some((c) => /pist[oó]n|émbolo/i.test(c.tipo || ''));
    const pistTbl = getNestedTbls(getRowCells(rows11[4])[1])[0];
    if (!hasPiston) {
      const cell1 = getRowCells(rows11[4])[1];
      if (cell1)
        for (const node of Array.from(cell1.childNodes))
          if (node.nodeType === 1 && (node as Element).localName !== 'tcPr')
            node.parentNode?.removeChild(node);
    } else if (pistTbl) {
      const r = getTblRows(pistTbl);
      if (r.length >= 7) {
        setCellVal(getRowCells(r[2])[2], dimVal(/^pist[oó]n/i, /^A$/i));
        setCellVal(getRowCells(r[3])[2], dimVal(/^pist[oó]n/i, /^B$/i));
        setCellVal(getRowCells(r[4])[2], dimVal(/^pist[oó]n/i, /^C$/i));
        setCellVal(getRowCells(r[5])[2], dimVal(/^pist[oó]n/i, /^D$/i));
        setCellVal(getRowCells(r[6])[1], dimVal(/^pist[oó]n/i, /luz/i));
      }
    }

    // 5. SOBRE-TAPA / PORTA-TAPA (Row 5, Cell 0) & BRIDA ROSCADA (Row 5, Cell 1)
    const stKey = Object.keys(report.dimensiones || {}).find((k) =>
      /sobre\s*[- ]?tapa|sobretapa|porta\s*[- ]?tapa/i.test(k),
    );
    const hasSeparateSobre = wordReportPlan(report).some(
      (p) =>
        p.dimensionTable &&
        /sobre\s*[- ]?tapa|sobretapa|porta\s*[- ]?tapa/i.test(p.dimensionTable.name),
    );
    const hasSobreTapa =
      (!!stKey ||
        (report.componentesEvaluados || []).some((c) =>
          /sobre\s*[- ]?tapa|sobretapa|porta\s*[- ]?tapa/i.test(c.tipo || ''),
        )) &&
      !hasSeparateSobre;
    const brKey = Object.keys(report.dimensiones || {}).find((k) => /brida\s*roscada/i.test(k));
    const hasSeparateBrida = wordReportPlan(report).some(
      (p) => p.dimensionTable && /brida\s*roscada/i.test(p.dimensionTable.name),
    );
    const hasBrida =
      (!!brKey ||
        (report.componentesEvaluados || []).some((c) => /brida\s*roscada/i.test(c.tipo || ''))) &&
      !hasSeparateBrida;

    if (!hasSobreTapa && !hasBrida) {
      rows11[5].parentNode?.removeChild(rows11[5]);
    } else {
      if (hasSobreTapa && stKey) {
        const stTbl = getNestedTbls(getRowCells(rows11[5])[0])[0];
        if (stTbl) {
          const r = getTblRows(stTbl);
          if (r.length >= 6) {
            setCellVal(getRowCells(r[2])[1], dimVal(stKey, /^A$|exterior/i));
            setCellVal(getRowCells(r[3])[1], dimVal(stKey, /^B$|interior/i));
            setCellVal(getRowCells(r[4])[1], dimVal(stKey, /^C$|sellado/i));
            setCellVal(getRowCells(r[5])[1], dimVal(stKey, /^D$|longitud|total/i));
          }
        }
      } else {
        const cell0 = getRowCells(rows11[5])[0];
        if (cell0)
          for (const node of Array.from(cell0.childNodes))
            if (node.nodeType === 1 && (node as Element).localName !== 'tcPr')
              node.parentNode?.removeChild(node);
      }
      if (hasBrida && brKey) {
        const brTbl = getNestedTbls(getRowCells(rows11[5])[1])[0];
        if (brTbl) {
          const r = getTblRows(brTbl);
          if (r.length >= 6) {
            setCellVal(getRowCells(r[2])[1], dimVal(brKey, /^A$|exterior/i));
            setCellVal(getRowCells(r[3])[1], dimVal(brKey, /^B$|interior/i));
            setCellVal(getRowCells(r[4])[1], dimVal(brKey, /^C$|sellado/i));
            setCellVal(getRowCells(r[5])[1], dimVal(brKey, /^D$|longitud|total/i));
          }
        }
      } else {
        const cell1 = getRowCells(rows11[5])[1];
        if (cell1)
          for (const node of Array.from(cell1.childNodes))
            if (node.nodeType === 1 && (node as Element).localName !== 'tcPr')
              node.parentNode?.removeChild(node);
      }
    }

    // 6. TAPA POSTERIOR (Row 6, Cell 0)
    const tpPostKey = Object.keys(report.dimensiones || {}).find((k) =>
      /tapa\s*posterior|tapa\s*trasera|tapa\s*de\s*fondo/i.test(k),
    );
    const hasSeparateTapaPost = wordReportPlan(report).some(
      (p) =>
        p.dimensionTable &&
        /tapa\s*posterior|tapa\s*trasera|tapa\s*de\s*fondo/i.test(p.dimensionTable.name),
    );
    const hasTapaPost =
      (!!tpPostKey ||
        (report.componentesEvaluados || []).some((c) =>
          /tapa\s*posterior|tapa\s*trasera|tapa\s*de\s*fondo/i.test(c.tipo || ''),
        )) &&
      !hasSeparateTapaPost;
    if (!hasTapaPost) {
      rows11[6].parentNode?.removeChild(rows11[6]);
    } else if (tpPostKey) {
      const tpostTbl = getNestedTbls(getRowCells(rows11[6])[0])[0];
      if (tpostTbl) {
        const r = getTblRows(tpostTbl);
        if (r.length >= 7) {
          setCellVal(getRowCells(r[2])[2], dimVal(tpPostKey, /^A$/i));
          setCellVal(getRowCells(r[3])[2], dimVal(tpPostKey, /^B$/i));
          setCellVal(getRowCells(r[4])[2], dimVal(tpPostKey, /^C$/i));
          setCellVal(getRowCells(r[5])[2], dimVal(tpPostKey, /^D$/i));
          setCellVal(getRowCells(r[6])[1], dimVal(tpPostKey, /luz/i));
        }
      }
    }

    return serialize.serializeToString(t11);
  };

  const populateStagePiece = (pieceName: string) => {
    if (!sourceTables[11]) return null;
    const rows11 = Array.from(sourceTables[11].children).filter((el) => el.localName === 'tr');
    const getNestedTbls = (el: Element) => Array.from(el.getElementsByTagNameNS(W, 'tbl'));
    const getTblRows = (tbl: Element) =>
      Array.from(tbl.children).filter((el) => el.localName === 'tr');
    const getRowCells = (tr: Element) =>
      Array.from(tr.children).filter((el) => el.localName === 'tc');
    const setCellVal = (tc: Element | undefined, val: string, size = 16) => {
      if (!tc) return;
      for (const node of Array.from(tc.childNodes))
        if (node.nodeType === 1 && (node as Element).localName !== 'tcPr')
          node.parentNode?.removeChild(node);
      const para = parser.parseFromString(
        `<w:body xmlns:w="${W}">${p(val, false, size)}</w:body>`,
        'application/xml',
      );
      for (const node of Array.from(para.documentElement.childNodes))
        tc.appendChild(doc.importNode(node, true));
    };
    const dimVal = (keyPattern: RegExp | string) => {
      const pieceKey =
        Object.keys(report.dimensiones || {}).find(
          (k) => k.toLowerCase() === pieceName.toLowerCase(),
        ) ||
        Object.keys(report.dimensiones || {}).find(
          (k) => /cuerpo\s*intermedio/i.test(k) && /cuerpo\s*intermedio/i.test(pieceName),
        ) ||
        pieceName;
      const dims = report.dimensiones?.[pieceKey] || {},
        units = report.dimensionUnits?.[pieceKey] || {};
      const foundKey =
        typeof keyPattern === 'string'
          ? Object.keys(dims).find((k) => k.toLowerCase() === keyPattern.toLowerCase())
          : Object.keys(dims).find((k) => keyPattern.test(k));
      if (!foundKey) return '';
      return formatDim(dims[foundKey], units[foundKey]);
    };

    if (/cuerpo\s*intermedio/i.test(pieceName) && rows11[3]) {
      const tbl = getNestedTbls(rows11[3])[0]?.cloneNode(true) as Element | undefined;
      if (tbl) {
        const r = getTblRows(tbl);
        if (r.length >= 6) {
          setCellVal(getRowCells(r[0])[0], pieceName.toUpperCase(), 18);
          setCellVal(getRowCells(r[1])[3], dimVal(/^A$/i));
          setCellVal(getRowCells(r[2])[3], dimVal(/^B$/i));
          setCellVal(getRowCells(r[3])[3], dimVal(/^C$/i));
          setCellVal(getRowCells(r[4])[3], dimVal(/^D$/i));
          setCellVal(getRowCells(r[5])[3], dimVal(/^E$/i));
          setCellVal(getRowCells(r[1])[5], dimVal(/pesta[ñn]a|apoyo|di[aá]metro\s*de\s*sellado/i));
          setCellVal(getRowCells(r[2])[5], dimVal(/sellado\s*para\s*tapa|sellado\s*tapa/i));
          setCellVal(getRowCells(r[3])[5], dimVal(/cromo|espesor/i));
          setCellVal(getRowCells(r[4])[5], dimVal(/flexi[oó]n/i));
          setCellVal(getRowCells(r[5])[5], dimVal(/dureza/i));
          return serialize.serializeToString(tbl);
        }
      }
    }
    if (/sobre\s*[- ]?tapa|sobretapa|porta\s*[- ]?tapa/i.test(pieceName) && rows11[5]) {
      const cell0 = getRowCells(rows11[5])[0];
      const tbl = getNestedTbls(cell0)[0]?.cloneNode(true) as Element | undefined;
      if (tbl) {
        const r = getTblRows(tbl);
        if (r.length >= 6) {
          setCellVal(getRowCells(r[0])[0], pieceName.toUpperCase(), 18);
          setCellVal(getRowCells(r[2])[1], dimVal(/^A$|exterior/i));
          setCellVal(getRowCells(r[3])[1], dimVal(/^B$|interior/i));
          setCellVal(getRowCells(r[4])[1], dimVal(/^C$|sellado/i));
          setCellVal(getRowCells(r[5])[1], dimVal(/^D$|longitud|total/i));
          return serialize.serializeToString(tbl);
        }
      }
    }
    if (/brida\s*roscada/i.test(pieceName) && rows11[5]) {
      const cell1 = getRowCells(rows11[5])[1];
      const tbl = getNestedTbls(cell1)[0]?.cloneNode(true) as Element | undefined;
      if (tbl) {
        const r = getTblRows(tbl);
        if (r.length >= 6) {
          setCellVal(getRowCells(r[0])[0], pieceName.toUpperCase(), 18);
          setCellVal(getRowCells(r[2])[1], dimVal(/^A$|exterior/i));
          setCellVal(getRowCells(r[3])[1], dimVal(/^B$|interior/i));
          setCellVal(getRowCells(r[4])[1], dimVal(/^C$|sellado/i));
          setCellVal(getRowCells(r[5])[1], dimVal(/^D$|longitud|total/i));
          return serialize.serializeToString(tbl);
        }
      }
    }
    if (/tapa\s*posterior/i.test(pieceName) && rows11[6]) {
      const cell0 = getRowCells(rows11[6])[0];
      const tbl = getNestedTbls(cell0)[0]?.cloneNode(true) as Element | undefined;
      if (tbl) {
        const r = getTblRows(tbl);
        if (r.length >= 7) {
          setCellVal(getRowCells(r[0])[0], pieceName.toUpperCase(), 18);
          setCellVal(getRowCells(r[2])[2], dimVal(/^A$/i));
          setCellVal(getRowCells(r[3])[2], dimVal(/^B$/i));
          setCellVal(getRowCells(r[4])[2], dimVal(/^C$/i));
          setCellVal(getRowCells(r[5])[2], dimVal(/^D$/i));
          setCellVal(getRowCells(r[6])[1], dimVal(/luz/i));
          return serialize.serializeToString(tbl);
        }
      }
    }
    return null;
  };

  const populateSpares = () => {
    if (!sourceTables[12]) return null;
    const t12 = sourceTables[12].cloneNode(true) as Element;
    const nested = t12.getElementsByTagNameNS(W, 'tbl')[0];
    if (nested) {
      const nRows = Array.from(nested.children).filter((el) => el.localName === 'tr');
      if (nRows.length >= 2) {
        const templateDataRow = nRows[1];
        for (const r of nRows.slice(1)) r.parentNode?.removeChild(r);

        const repuestos = report.repuestos || [];
        if (repuestos.length === 0) {
          nested.appendChild(templateDataRow);
        } else {
          for (const rep of repuestos) {
            const newRow = templateDataRow.cloneNode(true) as Element;
            const cells = Array.from(newRow.children).filter((el) => el.localName === 'tc');
            const setVal = (tc: Element | undefined, val: string) => {
              if (!tc) return;
              for (const node of Array.from(tc.childNodes))
                if (node.nodeType === 1 && (node as Element).localName !== 'tcPr')
                  node.parentNode?.removeChild(node);
              const pXml = parser.parseFromString(
                `<w:body xmlns:w="${W}"><w:p><w:pPr><w:spacing w:before="20" w:after="20"/><w:jc w:val="center"/><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="20"/></w:rPr></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="20"/></w:rPr><w:t xml:space="preserve">${esc(val)}</w:t></w:r></w:p></w:body>`,
                'application/xml',
              );
              for (const node of Array.from(pXml.documentElement.childNodes))
                tc.appendChild(doc.importNode(node, true));
            };
            setVal(cells[0], String(rep.item || ''));
            setVal(cells[1], rep.descripcion || '');
            setVal(cells[2], rep.np || '');
            setVal(cells[3], String(rep.cantidad || ''));
            nested.appendChild(newRow);
          }
        }
      }
    }
    return serialize.serializeToString(t12);
  };

  const populateWork = () => {
    if (!sourceTables[13]) return null;
    const t13 = sourceTables[13].cloneNode(true) as Element;
    const rows = Array.from(t13.children).filter((el) => el.localName === 'tr');
    if (rows.length >= 2) {
      const tc = Array.from(rows[1].children).filter((el) => el.localName === 'tc')[0];
      if (tc) {
        for (const node of Array.from(tc.childNodes))
          if (node.nodeType === 1 && (node as Element).localName !== 'tcPr')
            node.parentNode?.removeChild(node);
        const trabajos = (report.trabajos || []).filter((t) => t.trim());
        let xml = `<w:body xmlns:w="${W}">`;
        if (trabajos.length) {
          for (const item of trabajos) {
            const lines = item
              .split(/\r?\n/)
              .map((l) => l.trim())
              .filter(Boolean);
            for (const line of lines.length ? lines : [item]) {
              xml += `<w:p><w:pPr><w:spacing w:before="20" w:after="20"/><w:ind w:left="720"/><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="20"/></w:rPr></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="20"/></w:rPr><w:t xml:space="preserve">• ${esc(line)}</w:t></w:r></w:p>`;
            }
          }
        } else {
          xml += `<w:p><w:pPr><w:spacing w:before="20" w:after="20"/><w:ind w:left="720"/><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="20"/></w:rPr></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="20"/></w:rPr><w:t>•</w:t></w:r></w:p>`;
        }
        xml += `</w:body>`;
        const parsed = parser.parseFromString(xml, 'application/xml');
        for (const node of Array.from(parsed.documentElement.childNodes))
          tc.appendChild(doc.importNode(node, true));
      }
    }
    return serialize.serializeToString(t13);
  };

  const populateConclusions = () => {
    if (!sourceTables[14]) return null;
    const t14 = sourceTables[14].cloneNode(true) as Element;
    const rows = Array.from(t14.children).filter((el) => el.localName === 'tr');
    if (rows.length >= 2) {
      const tc = Array.from(rows[1].children).filter((el) => el.localName === 'tc')[0];
      if (tc) {
        for (const node of Array.from(tc.childNodes))
          if (node.nodeType === 1 && (node as Element).localName !== 'tcPr')
            node.parentNode?.removeChild(node);
        const conclusiones = (report.conclusiones || []).filter((c) => c.trim());
        let xml = `<w:body xmlns:w="${W}">`;
        if (conclusiones.length) {
          for (const item of conclusiones) {
            const lines = item
              .split(/\r?\n/)
              .map((l) => l.trim())
              .filter(Boolean);
            for (const line of lines.length ? lines : [item]) {
              xml += `<w:p><w:pPr><w:spacing w:before="20" w:after="20"/><w:ind w:left="720"/><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="20"/></w:rPr></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="20"/></w:rPr><w:t xml:space="preserve">• ${esc(line)}</w:t></w:r></w:p>`;
            }
          }
        } else {
          xml += `<w:p><w:pPr><w:spacing w:before="20" w:after="20"/><w:ind w:left="720"/><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="20"/></w:rPr></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="20"/></w:rPr><w:t>•</w:t></w:r></w:p>`;
        }
        xml += `</w:body>`;
        const parsed = parser.parseFromString(xml, 'application/xml');
        for (const node of Array.from(parsed.documentElement.childNodes))
          tc.appendChild(doc.importNode(node, true));
      }
    }
    return serialize.serializeToString(t14);
  };

  const signaturesXml = `<w:p><w:pPr><w:spacing w:before="400" w:after="0"/><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:b/><w:sz w:val="20"/></w:rPr><w:t>Ing. Henry Pala Reyes</w:t></w:r></w:p><w:p><w:pPr><w:spacing w:before="40" w:after="0"/><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="18"/></w:rPr><w:t>Jefe de Operaciones</w:t></w:r></w:p>`;

  const parts: string[] = [];

  // 1. Cover
  parts.push(await cover());

  const plan = wordReportPlan(report);

  // Arrival comment continuation (if any)
  for (const pPage of plan.filter((p) => p.kind === 'cover' && p.continuation)) {
    parts.push('<w:p><w:r><w:br w:type="page"/></w:r></w:p>');
    parts.push(p(pPage.title + ' · CONTINUACIÓN', true));
    for (const block of pPage.blocks) {
      if (block.label && block.label !== '•') parts.push(p(block.label, true));
      if (!block.heading) parts.push(p(block.lines.join('')));
    }
  }

  // 2. Component Evaluations (5. DESCRIPCION)
  const comps = report.componentesEvaluados || [];
  if (comps.length) {
    parts.push('<w:p><w:r><w:br w:type="page"/></w:r></w:p>');
    if (sourceTables[5]) {
      parts.push(serialize.serializeToString(sourceTables[5]));
      parts.push('<w:p><w:pPr><w:spacing w:before="40" w:after="40"/></w:pPr></w:p>');
    }
    for (let ci = 0; ci < comps.length; ci++) {
      if (ci > 0 && ci % 2 === 0) {
        parts.push('<w:p><w:r><w:br w:type="page"/></w:r></w:p>');
      }
      const c = comps[ci];
      const cXml = await buildComponentTable(c, c.fotos || []);
      parts.push(cXml);
      parts.push('<w:p><w:pPr><w:spacing w:before="60" w:after="60"/></w:pPr></w:p>');
    }
  }

  // 3. Control Dimensional
  parts.push('<w:p><w:r><w:br w:type="page"/></w:r></w:p>');
  const tmplDims = populateTemplateDimensions();
  if (tmplDims) {
    parts.push(tmplDims);
  } else {
    const dimBlocks = wordDimensionBlocks(report);
    parts.push(
      await wordDimensionsXml(dimBlocks, (block, width, height) =>
        photo(
          {
            id: 'diagram-' + block.family,
            nombre: 'Esquema original de ' + block.name,
            dataUrl: '/api/local/report-template/ot2321/assets/' + block.image,
            orientationMode: 'manual',
            rotation: 0,
          },
          width,
          height,
        ),
      ),
    );
  }

  // Multistage extra pieces
  for (const pPage of plan.filter((p) => p.dimensionTable)) {
    parts.push('<w:p><w:r><w:br w:type="page"/></w:r></w:p>');
    const stageXml = populateStagePiece(pPage.dimensionTable!.name);
    if (stageXml) {
      parts.push(stageXml);
    } else {
      if (pPage.dimensionTable!.image) {
        const isTapa =
          pPage.dimensionTable!.family === 'tapa' ||
          /tapa|sobre|brida/i.test(pPage.dimensionTable!.name);
        const imgId =
          'diagram-' + pPage.dimensionTable!.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        const imgName = 'Esquema de ' + pPage.dimensionTable!.name;
        const imgUrl =
          pPage.dimensionTable!.imageSrc ||
          (isTapa ? '/control-dim/SOBRE TAPA.png' : '/control-dim/CUERPO INTERMEDIO.png');
        parts.push(
          await photo(
            { id: imgId, nombre: imgName, dataUrl: imgUrl, orientationMode: 'manual', rotation: 0 },
            isTapa ? 340 : 480,
            isTapa ? 190 : 174,
          ),
        );
      }
      parts.push(
        table([
          row(
            ['Cota', 'Valor', 'Unidad'].map((v, i) => cell(p(v, true, 22), [5700, 3100, 1560][i])),
          ),
          ...pPage.dimensionTable!.rows.map((reading) =>
            row(
              reading.lines.map((lines, i) =>
                cell(p(lines.join(''), false, 22), [5700, 3100, 1560][i]),
              ),
            ),
          ),
        ]),
      );
    }
  }

  // 4. Spares, Work, Conclusions
  parts.push('<w:p><w:r><w:br w:type="page"/></w:r></w:p>');
  const sparesXml = populateSpares();
  if (sparesXml) {
    parts.push(sparesXml);
  } else if ((report.repuestos || []).length) {
    parts.push(
      table([
        row(['ITEM', 'DESCRIPCIÓN', 'N° PARTE', 'CANT.'].map((v) => cell(p(v, true, 20), 2600))),
        ...(report.repuestos || []).map((r) =>
          row(
            [String(r.item), r.descripcion, r.np, r.cantidad].map((v) =>
              cell(p(v, false, 20), 2600),
            ),
          ),
        ),
      ]),
    );
  }
  parts.push('<w:p><w:pPr><w:spacing w:before="60" w:after="60"/></w:pPr></w:p>');

  const workXml = populateWork();
  if (workXml) {
    parts.push(workXml);
  }
  parts.push('<w:p><w:pPr><w:spacing w:before="60" w:after="60"/></w:pPr></w:p>');

  const conclusionsXml = populateConclusions();
  if (conclusionsXml) {
    parts.push(conclusionsXml);
  }

  // Signatures
  parts.push(signaturesXml);

  const content = parser.parseFromString(
    `<w:body xmlns:w="${W}">${parts.join('')}</w:body>`,
    'application/xml',
  );
  if (content.querySelector('parsererror')) throw new Error('No se pudo componer Word');
  while (body.firstChild) body.removeChild(body.firstChild);
  for (const node of Array.from(content.documentElement.childNodes))
    body.appendChild(doc.importNode(node, true));
  body.appendChild(section);
  zip.file('word/document.xml', serialize.serializeToString(doc));
  zip.file('word/_rels/document.xml.rels', serialize.serializeToString(rels));
  zip.file('[Content_Types].xml', serialize.serializeToString(types));
  // Drop template photographs that are no longer referenced by any Word part.
  const bodyXml = parts.join('');
  for (const rel of Array.from(rels.documentElement.children)) {
    if (rel.getAttribute('Type')?.endsWith('/image')) {
      const id = rel.getAttribute('Id') || '';
      if (!id.startsWith('hpiPhoto') && !bodyXml.includes(`="${id}"`)) rel.remove();
    }
  }
  zip.file('word/_rels/document.xml.rels', serialize.serializeToString(rels));
  const referencedMedia = new Set<string>();
  for (const [path, file] of Object.entries(zip.files)) {
    if (!path.endsWith('.rels')) continue;
    const xml = parser.parseFromString(file.asText(), 'application/xml');
    for (const rel of Array.from(xml.documentElement.children)) {
      const target = rel.getAttribute('Target') || '';
      if (target.startsWith('media/')) referencedMedia.add('word/' + target);
      else if (target.startsWith('../media/')) referencedMedia.add('word/' + target.slice(3));
    }
  }
  for (const path of Object.keys(zip.files))
    if (path.startsWith('word/media/') && !path.endsWith('/') && !referencedMedia.has(path))
      zip.remove(path);
  const core = parser.parseFromString(
    zip.file('docProps/core.xml')?.asText() || '',
    'application/xml',
  );
  if (!core.querySelector('parsererror')) {
    const dc = 'http://purl.org/dc/elements/1.1/';
    const setProperty = (key: string, value: string) => {
      let node = core.getElementsByTagNameNS(dc, key)[0];
      if (!node) {
        node = core.createElementNS(dc, 'dc:' + key);
        core.documentElement.appendChild(node);
      }
      node.textContent = value;
    };
    const version =
      report.savedAt && report.savedRevision
        ? 'V' + String(report.savedRevision).padStart(4, '0')
        : 'SIN-GUARDAR';
    const identity = [report.documentCode || 'Informe', version, 'OT ' + report.ot].join(' · ');
    setProperty('title', 'Informe técnico ' + identity);
    setProperty('identifier', identity);
    setProperty('subject', identity);
    setProperty('creator', 'HPI Manufacturing');
    zip.file('docProps/core.xml', serialize.serializeToString(core));
  }
  return zip.generate({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    compression: 'DEFLATE',
  });
}
export function triggerDocxDownload(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob),
    link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
