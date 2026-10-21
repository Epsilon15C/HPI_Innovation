import PizZip from 'pizzip';
import { Evaluation, ComponenteEvaluado, ComponenteDimensional } from '../types/hpi';
import { inicializarComponentesDimensionales } from './dimensionalRules';

// Namespaces oficiales OpenXML
const W_NS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const R_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const REL_NS = 'http://schemas.openxmlformats.org/package/2006/relationships';
const A_NS = 'http://schemas.openxmlformats.org/drawingml/2006/main';
const PIC_NS = 'http://schemas.openxmlformats.org/drawingml/2006/picture';
const WP_NS = 'http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing';

// Conversión de unidades métricas a EMUs (1 cm = 360,000 EMUs)
const CM_TO_EMU = 360000;

interface DecodedImage {
  buffer: Uint8Array;
  width: number;
  height: number;
  ext: 'png' | 'jpeg';
}

/**
 * Obtiene las dimensiones físicas y el buffer binario de una imagen en Base64 o URL
 * utilizando las APIs nativas del navegador (HTML5 Image API).
 */
async function processImageForDocx(dataUrl: string): Promise<DecodedImage | null> {
  if (!dataUrl || typeof dataUrl !== 'string') return null;

  try {
    // 1. Obtener dimensiones mediante Image() nativo
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = (e) => reject(new Error('No se pudo cargar la imagen: ' + e));
      img.src = dataUrl;
    });

    const width = img.naturalWidth || img.width || 800;
    const height = img.naturalHeight || img.height || 600;

    // 2. Extraer bytes binarios
    if (dataUrl.startsWith('data:image/')) {
      const commaIdx = dataUrl.indexOf(',');
      const header = dataUrl.substring(0, commaIdx);
      const b64 = dataUrl.substring(commaIdx + 1);
      const ext = header.includes('png') ? 'png' : 'jpeg';

      const binaryStr = atob(b64);
      const len = binaryStr.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryStr.charCodeAt(i);
      }
      return { buffer: bytes, width, height, ext };
    }

    // Si es una URL externa o relativa
    const resp = await fetch(dataUrl);
    const blob = await resp.blob();
    const arrBuff = await blob.arrayBuffer();
    const ext = blob.type.includes('png') ? 'png' : 'jpeg';
    return { buffer: new Uint8Array(arrBuff), width, height, ext };
  } catch (err) {
    console.warn('[DocxClient] Error procesando imagen:', err);
    return null;
  }
}

/**
 * Retorna las filas directas (<w:tr>) de un elemento <w:tbl> sin colisionar con tablas anidadas
 */
function getDirectRows(table: Element): Element[] {
  const rows: Element[] = [];
  for (let i = 0; i < table.childNodes.length; i++) {
    const node = table.childNodes[i];
    if (node.nodeType === 1 && (node as Element).localName === 'tr') {
      rows.push(node as Element);
    }
  }
  return rows;
}

/**
 * Retorna las celdas directas (<w:tc>) de un elemento <w:tr>
 */
function getDirectCells(row: Element): Element[] {
  const cells: Element[] = [];
  for (let i = 0; i < row.childNodes.length; i++) {
    const node = row.childNodes[i];
    if (node.nodeType === 1 && (node as Element).localName === 'tc') {
      cells.push(node as Element);
    }
  }
  return cells;
}

/**
 * Limpia el contenido de una celda preservando rigurosamente su elemento de propiedades <w:tcPr>
 * para no perder anchos (tcW), fusiones de columnas (gridSpan), alineaciones ni bordes.
 */
function clearCellContents(cell: Element): Element | null {
  let tcPr: Element | null = null;
  for (let i = 0; i < cell.childNodes.length; i++) {
    const n = cell.childNodes[i];
    if (n.nodeType === 1 && (n as Element).localName === 'tcPr') {
      tcPr = n as Element;
      break;
    }
  }
  while (cell.firstChild) {
    cell.removeChild(cell.firstChild);
  }
  if (tcPr) {
    cell.appendChild(tcPr);
  }
  return tcPr;
}

/**
 * Aplica tipografía Arial (con o sin negrita, color y alineación) a una celda preservando <w:tcPr>
 */
function setCellText(
  cell: Element,
  text: string,
  xmlDoc: Document,
  options?: { bold?: boolean; italic?: boolean; sizePt?: number; align?: 'left' | 'center' | 'right'; color?: string }
) {
  const bold = options?.bold || false;
  const italic = options?.italic || false;
  const sizePt = options?.sizePt || 10;
  const align = options?.align || 'left';
  const color = options?.color;

  clearCellContents(cell);

  const p = xmlDoc.createElementNS(W_NS, 'w:p');
  const pPr = xmlDoc.createElementNS(W_NS, 'w:pPr');

  if (align !== 'left') {
    const jc = xmlDoc.createElementNS(W_NS, 'w:jc');
    jc.setAttributeNS(W_NS, 'w:val', align);
    pPr.appendChild(jc);
  }

  const spacing = xmlDoc.createElementNS(W_NS, 'w:spacing');
  spacing.setAttributeNS(W_NS, 'w:before', '0');
  spacing.setAttributeNS(W_NS, 'w:after', '0');
  pPr.appendChild(spacing);

  p.appendChild(pPr);

  const r = xmlDoc.createElementNS(W_NS, 'w:r');
  const rPr = xmlDoc.createElementNS(W_NS, 'w:rPr');

  const rFonts = xmlDoc.createElementNS(W_NS, 'w:rFonts');
  rFonts.setAttributeNS(W_NS, 'w:ascii', 'Arial');
  rFonts.setAttributeNS(W_NS, 'w:hAnsi', 'Arial');
  rFonts.setAttributeNS(W_NS, 'w:eastAsia', 'Arial');
  rFonts.setAttributeNS(W_NS, 'w:cs', 'Arial');
  rPr.appendChild(rFonts);

  if (bold) {
    rPr.appendChild(xmlDoc.createElementNS(W_NS, 'w:b'));
  }
  if (italic) {
    rPr.appendChild(xmlDoc.createElementNS(W_NS, 'w:i'));
  }
  if (color) {
    const colorElem = xmlDoc.createElementNS(W_NS, 'w:color');
    colorElem.setAttributeNS(W_NS, 'w:val', color);
    rPr.appendChild(colorElem);
  }

  const szVal = String(sizePt * 2);
  const sz = xmlDoc.createElementNS(W_NS, 'w:sz');
  sz.setAttributeNS(W_NS, 'w:val', szVal);
  rPr.appendChild(sz);
  const szCs = xmlDoc.createElementNS(W_NS, 'w:szCs');
  szCs.setAttributeNS(W_NS, 'w:val', szVal);
  rPr.appendChild(szCs);

  r.appendChild(rPr);

  const t = xmlDoc.createElementNS(W_NS, 'w:t');
  t.setAttribute('xml:space', 'preserve');
  t.textContent = text || '';
  r.appendChild(t);

  p.appendChild(r);
  cell.appendChild(p);
}

/**
 * Añade cantSplit para evitar que una fila de tabla se divida entre dos páginas
 */
function setCantSplit(row: Element, xmlDoc: Document) {
  let trPr: Element | null = null;
  for (let i = 0; i < row.childNodes.length; i++) {
    const n = row.childNodes[i];
    if (n.nodeType === 1 && (n as Element).localName === 'trPr') {
      trPr = n as Element;
      break;
    }
  }

  if (!trPr) {
    trPr = xmlDoc.createElementNS(W_NS, 'w:trPr');
    row.insertBefore(trPr, row.firstChild);
  }

  let hasCantSplit = false;
  for (let i = 0; i < trPr.childNodes.length; i++) {
    if ((trPr.childNodes[i] as Element).localName === 'cantSplit') {
      hasCantSplit = true;
      break;
    }
  }

  if (!hasCantSplit) {
    trPr.appendChild(xmlDoc.createElementNS(W_NS, 'w:cantSplit'));
  }
}

/**
 * Añade tblHeader para que la fila de cabecera se repita si la tabla se extiende
 */
function setTblHeader(row: Element, xmlDoc: Document) {
  let trPr: Element | null = null;
  for (let i = 0; i < row.childNodes.length; i++) {
    const n = row.childNodes[i];
    if (n.nodeType === 1 && (n as Element).localName === 'trPr') {
      trPr = n as Element;
      break;
    }
  }

  if (!trPr) {
    trPr = xmlDoc.createElementNS(W_NS, 'w:trPr');
    row.insertBefore(trPr, row.firstChild);
  }

  const tblHeader = xmlDoc.createElementNS(W_NS, 'w:tblHeader');
  tblHeader.setAttributeNS(W_NS, 'w:val', 'true');
  trPr.appendChild(tblHeader);
}

/**
 * Inserta un elemento <w:drawing> con una imagen referenciada en una celda
 */
function setCellImage(
  cell: Element,
  relId: string,
  imgId: number,
  widthEmus: number,
  heightEmus: number,
  xmlDoc: Document
) {
  clearCellContents(cell);

  const p = xmlDoc.createElementNS(W_NS, 'w:p');
  const pPr = xmlDoc.createElementNS(W_NS, 'w:pPr');
  const jc = xmlDoc.createElementNS(W_NS, 'w:jc');
  jc.setAttributeNS(W_NS, 'w:val', 'center');
  pPr.appendChild(jc);

  const spacing = xmlDoc.createElementNS(W_NS, 'w:spacing');
  spacing.setAttributeNS(W_NS, 'w:before', '0');
  spacing.setAttributeNS(W_NS, 'w:after', '0');
  pPr.appendChild(spacing);

  p.appendChild(pPr);

  const r = xmlDoc.createElementNS(W_NS, 'w:r');

  const drawingXml = `
    <w:drawing xmlns:w="${W_NS}">
      <wp:inline distT="0" distB="0" distL="0" distR="0" xmlns:wp="${WP_NS}">
        <wp:extent cx="${Math.round(widthEmus)}" cy="${Math.round(heightEmus)}"/>
        <wp:effectExtent l="0" t="0" r="0" b="0"/>
        <wp:docPr id="${imgId}" name="Picture ${imgId}"/>
        <wp:cNvGraphicFramePr>
          <a:graphicFrameLocks xmlns:a="${A_NS}" noChangeAspect="1"/>
        </wp:cNvGraphicFramePr>
        <a:graphic xmlns:a="${A_NS}">
          <a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">
            <pic:pic xmlns:pic="${PIC_NS}">
              <pic:nvPicPr>
                <pic:cNvPr id="${imgId}" name="Img${imgId}"/>
                <pic:cNvPicPr/>
              </pic:nvPicPr>
              <pic:blipFill>
                <a:blip xmlns:r="${R_NS}" r:embed="${relId}"/>
                <a:stretch>
                  <a:fillRect/>
                </a:stretch>
              </pic:blipFill>
              <pic:spPr>
                <a:xfrm>
                  <a:off x="0" y="0"/>
                  <a:ext cx="${Math.round(widthEmus)}" cy="${Math.round(heightEmus)}"/>
                </a:xfrm>
                <a:prstGeom prst="rect">
                  <a:avLst/>
                </a:prstGeom>
              </pic:spPr>
            </pic:pic>
          </a:graphicData>
        </a:graphic>
      </wp:inline>
    </w:drawing>
  `.trim();

  const drawingDoc = new DOMParser().parseFromString(drawingXml, 'application/xml');
  const drawingNode = xmlDoc.importNode(drawingDoc.documentElement, true);
  r.appendChild(drawingNode);
  p.appendChild(r);
  cell.appendChild(p);
}

/**
 * Función principal que genera el archivo DOCX oficial de HPI 100% en el Navegador
 */

/**
 * Busca la primera tabla (<w:tbl>) dentro de un elemento padre
 */
function findFirstTable(parent: Element): Element | null {
  for (let i = 0; i < parent.childNodes.length; i++) {
    const node = parent.childNodes[i];
    if (node.nodeType === 1 && (node as Element).localName === 'tbl') {
      return node as Element;
    }
  }
  const allTbls = parent.getElementsByTagNameNS(W_NS, 'tbl');
  if (allTbls.length > 0) return allTbls[0];
  const fallback = parent.getElementsByTagName('w:tbl');
  return fallback.length > 0 ? fallback[0] : null;
}

/**
 * Rellena las medidas y título de una tabla de Control Dimensional tipo Camisa
 */
function populateCamisaDocxTable(tbl: Element, comp: ComponenteDimensional, xmlDoc: Document) {
  const rows = getDirectRows(tbl);
  rows.forEach(r => setCantSplit(r, xmlDoc));

  // R0: Título de la pieza
  if (rows.length > 0) {
    const c0 = getDirectCells(rows[0])[0];
    if (c0) setCellText(c0, comp.nombre.toUpperCase(), xmlDoc, { bold: true, sizePt: 9 });
  }

  // R1: F (Ø Interior de ojo u horquilla)
  if (rows.length > 1) {
    const c = getDirectCells(rows[1])[4];
    if (c) setCellText(c, comp.medidas['F'] || '', xmlDoc, { align: 'center', sizePt: 9 });
  }
  // R2: G (Ø Interior de cojinete o rótula)
  if (rows.length > 2) {
    const c = getDirectCells(rows[2])[4];
    if (c) setCellText(c, comp.medidas['G'] || '', xmlDoc, { align: 'center', sizePt: 9 });
  }
  // R3: H (Ancho ojo u horquilla)
  if (rows.length > 3) {
    const c = getDirectCells(rows[3])[4];
    if (c) setCellText(c, comp.medidas['H'] || '', xmlDoc, { align: 'center', sizePt: 9 });
  }
  // R5: D (Long. de bruñido)
  if (rows.length > 5) {
    const c = getDirectCells(rows[5])[4];
    if (c) setCellText(c, comp.medidas['D'] || '', xmlDoc, { align: 'center', sizePt: 9 });
  }
  // R6: E (Long. Total)
  if (rows.length > 6) {
    const c = getDirectCells(rows[6])[4];
    if (c) setCellText(c, comp.medidas['E'] || '', xmlDoc, { align: 'center', sizePt: 9 });
  }
  // R7: A1, A2, A3, A4 (Ø Interiores)
  if (rows.length > 7) {
    const cells7 = getDirectCells(rows[7]);
    if (cells7[2]) setCellText(cells7[2], comp.medidas['A1'] || '', xmlDoc, { align: 'center', sizePt: 9 });
    if (cells7[4]) setCellText(cells7[4], comp.medidas['A2'] || '', xmlDoc, { align: 'center', sizePt: 9 });
    if (cells7[6]) setCellText(cells7[6], comp.medidas['A3'] || '', xmlDoc, { align: 'center', sizePt: 9 });
    if (cells7[8]) setCellText(cells7[8], comp.medidas['A4'] || '', xmlDoc, { align: 'center', sizePt: 9 });
  }
  // R8: C (Ø Exterior)
  if (rows.length > 8) {
    const c = getDirectCells(rows[8])[2];
    if (c) setCellText(c, comp.medidas['C'] || '', xmlDoc, { align: 'center', sizePt: 9 });
  }
  // R10: Flexión y Diámetro de sellado
  if (rows.length > 10) {
    const cells10 = getDirectCells(rows[10]);
    if (cells10[1]) setCellText(cells10[1], comp.medidas['flexion_1'] || comp.medidas['flexion'] || '', xmlDoc, { align: 'center', sizePt: 9 });
    if (cells10[4]) setCellText(cells10[4], comp.medidas['diametro_sellado'] || '', xmlDoc, { align: 'center', sizePt: 9 });
  }
}

/**
 * Rellena las medidas y título de una tabla de Control Dimensional tipo Vástago
 */
function populateVastagoDocxTable(tbl: Element, comp: ComponenteDimensional, xmlDoc: Document) {
  const rows = getDirectRows(tbl);
  rows.forEach(r => setCantSplit(r, xmlDoc));

  // R0: Título de la pieza
  if (rows.length > 0) {
    const c0 = getDirectCells(rows[0])[0];
    if (c0) setCellText(c0, comp.nombre.toUpperCase(), xmlDoc, { bold: true, sizePt: 9 });
  }

  // R1: F (Ø Interior de ojo u horquilla)
  if (rows.length > 1) {
    const c = getDirectCells(rows[1])[4];
    if (c) setCellText(c, comp.medidas['F'] || '', xmlDoc, { align: 'center', sizePt: 9 });
  }
  // R2: G (Ø Interior de cojinete o rótula)
  if (rows.length > 2) {
    const c = getDirectCells(rows[2])[4];
    if (c) setCellText(c, comp.medidas['G'] || '', xmlDoc, { align: 'center', sizePt: 9 });
  }
  // R3: H (Ancho ojo u horquilla)
  if (rows.length > 3) {
    const c = getDirectCells(rows[3])[4];
    if (c) setCellText(c, comp.medidas['H'] || '', xmlDoc, { align: 'center', sizePt: 9 });
  }
  // R5: D (Long. de cromado)
  if (rows.length > 5) {
    const c = getDirectCells(rows[5])[4];
    if (c) setCellText(c, comp.medidas['D'] || '', xmlDoc, { align: 'center', sizePt: 9 });
  }
  // R6: E (Long. Total)
  if (rows.length > 6) {
    const c = getDirectCells(rows[6])[4];
    if (c) setCellText(c, comp.medidas['E'] || '', xmlDoc, { align: 'center', sizePt: 9 });
  }
  // R7: A1, A2, A3, A4 (Ø de vástago)
  if (rows.length > 7) {
    const cells7 = getDirectCells(rows[7]);
    if (cells7[2]) setCellText(cells7[2], comp.medidas['A1'] || '', xmlDoc, { align: 'center', sizePt: 9 });
    if (cells7[4]) setCellText(cells7[4], comp.medidas['A2'] || '', xmlDoc, { align: 'center', sizePt: 9 });
    if (cells7[6]) setCellText(cells7[6], comp.medidas['A3'] || '', xmlDoc, { align: 'center', sizePt: 9 });
    if (cells7[8]) setCellText(cells7[8], comp.medidas['A4'] || '', xmlDoc, { align: 'center', sizePt: 9 });
  }
  // R8: C (Ø Espiga)
  if (rows.length > 8) {
    const c = getDirectCells(rows[8])[2];
    if (c) setCellText(c, comp.medidas['C'] || '', xmlDoc, { align: 'center', sizePt: 9 });
  }
  // R10: Flexión y Diámetro de espiga / sellado
  if (rows.length > 10) {
    const cells10 = getDirectCells(rows[10]);
    if (cells10[1]) setCellText(cells10[1], comp.medidas['flexion_1'] || comp.medidas['flexion'] || '', xmlDoc, { align: 'center', sizePt: 9 });
    if (cells10[4]) setCellText(cells10[4], comp.medidas['diametro_sellado'] || '', xmlDoc, { align: 'center', sizePt: 9 });
  }
}

/**
 * Rellena las medidas y título de una tabla de Control Dimensional tipo Tapa
 */
function populateTapaDocxTable(tbl: Element, comp: ComponenteDimensional, xmlDoc: Document) {
  const rows = getDirectRows(tbl);
  rows.forEach(r => setCantSplit(r, xmlDoc));

  // R0: Título de la pieza
  if (rows.length > 0) {
    const c0 = getDirectCells(rows[0])[0];
    if (c0) setCellText(c0, comp.nombre.toUpperCase(), xmlDoc, { bold: true, sizePt: 9, color: 'FFFFFF' });
  }

  // R2: Ø exterior (A)
  if (rows.length > 2) {
    const c = getDirectCells(rows[2])[2];
    if (c) setCellText(c, comp.medidas['A'] || '', xmlDoc, { align: 'center', sizePt: 9 });
  }
  // R3: Ø apoyo sello principal (B)
  if (rows.length > 3) {
    const c = getDirectCells(rows[3])[2];
    if (c) setCellText(c, comp.medidas['B'] || '', xmlDoc, { align: 'center', sizePt: 9 });
  }
  // R4: Ø DE SELLADO (C)
  if (rows.length > 4) {
    const c = getDirectCells(rows[4])[2];
    if (c) setCellText(c, comp.medidas['C'] || '', xmlDoc, { align: 'center', sizePt: 9 });
  }
  // R5: Long. total (D)
  if (rows.length > 5) {
    const c = getDirectCells(rows[5])[2];
    if (c) setCellText(c, comp.medidas['D'] || '', xmlDoc, { align: 'center', sizePt: 9 });
  }
  // R6: Luz entre sellados de tapa/Cilindro
  if (rows.length > 6) {
    const c = getDirectCells(rows[6])[1];
    if (c) setCellText(c, comp.medidas['luz_sellados'] || '', xmlDoc, { align: 'center', sizePt: 9 });
  }
}

/**
 * Rellena las medidas y título de una tabla de Control Dimensional tipo Pistón
 */
function populatePistonDocxTable(tbl: Element, comp: ComponenteDimensional, xmlDoc: Document) {
  const rows = getDirectRows(tbl);
  rows.forEach(r => setCantSplit(r, xmlDoc));

  // R0: Título de la pieza
  if (rows.length > 0) {
    const c0 = getDirectCells(rows[0])[0];
    if (c0) setCellText(c0, comp.nombre.toUpperCase(), xmlDoc, { bold: true, sizePt: 9, color: 'FFFFFF' });
  }

  // R2: Ø exterior (A)
  if (rows.length > 2) {
    const c = getDirectCells(rows[2])[2];
    if (c) setCellText(c, comp.medidas['A'] || '', xmlDoc, { align: 'center', sizePt: 9 });
  }
  // R3: Ø Interior (B)
  if (rows.length > 3) {
    const c = getDirectCells(rows[3])[2];
    if (c) setCellText(c, comp.medidas['B'] || '', xmlDoc, { align: 'center', sizePt: 9 });
  }
  // R4: Ø DE SELLADO (C)
  if (rows.length > 4) {
    const c = getDirectCells(rows[4])[2];
    if (c) setCellText(c, comp.medidas['C'] || '', xmlDoc, { align: 'center', sizePt: 9 });
  }
  // R5: Long. total (D)
  if (rows.length > 5) {
    const c = getDirectCells(rows[5])[2];
    if (c) setCellText(c, comp.medidas['D'] || '', xmlDoc, { align: 'center', sizePt: 9 });
  }
  // R6: Luz entre sellados de pistón / Vástago
  if (rows.length > 6) {
    const c = getDirectCells(rows[6])[1];
    if (c) setCellText(c, comp.medidas['luz_sellados'] || '', xmlDoc, { align: 'center', sizePt: 9 });
  }
}

/**
 * Rellena las medidas y título de una tabla de Control Dimensional tipo Cuerpo Intermedio
 */
function populateCuerpoIntermedioDocxTable(
  tbl: Element,
  comp: ComponenteDimensional,
  xmlDoc: Document,
  imgDecoded: DecodedImage | null,
  registerImage: (img: DecodedImage) => string,
  imgId: number
) {
  const rows = getDirectRows(tbl);
  rows.forEach(r => setCantSplit(r, xmlDoc));

  // R0: Título y etiqueta de apoyos
  if (rows.length > 0) {
    const cells0 = getDirectCells(rows[0]);
    if (cells0[0]) setCellText(cells0[0], comp.nombre.toUpperCase(), xmlDoc, { bold: true, sizePt: 9 });
    if (cells0[1]) setCellText(cells0[1], 'MEDIDAS Y SELLOS:', xmlDoc, { bold: true, sizePt: 8 });
  }

  // R1: Diagrama de Cuerpo Intermedio en C0 y medidas en C2..C4
  if (rows.length > 1) {
    const cells1 = getDirectCells(rows[1]);
    if (imgDecoded && cells1[0]) {
      const relId = registerImage(imgDecoded);
      setCellImage(cells1[0], relId, imgId, 6.2 * CM_TO_EMU, 1.8 * CM_TO_EMU, xmlDoc);
    }
    if (cells1[1]) clearCellContents(cells1[1]);
    if (cells1[2]) setCellText(cells1[2], 'Pestaña apoyo sello ppal:', xmlDoc, { sizePt: 8 });
    if (cells1[3]) setCellText(cells1[3], '', xmlDoc);
    if (cells1[4]) setCellText(cells1[4], comp.medidas['pestana_apoyo'] || '', xmlDoc, { align: 'center', sizePt: 9 });
  }

  // R2: Ø sellado tapa
  if (rows.length > 2) {
    const cells2 = getDirectCells(rows[2]);
    if (cells2[2]) setCellText(cells2[2], 'Ø sellado para tapa:', xmlDoc, { sizePt: 8 });
    if (cells2[3]) setCellText(cells2[3], '', xmlDoc);
    if (cells2[4]) setCellText(cells2[4], comp.medidas['diametro_sellado_tapa'] || '', xmlDoc, { align: 'center', sizePt: 9 });
  }

  // R3: Longitud cromada (C)
  if (rows.length > 3) {
    const cells3 = getDirectCells(rows[3]);
    if (cells3[2]) setCellText(cells3[2], 'Longitud cromada:', xmlDoc, { sizePt: 8 });
    if (cells3[3]) setCellText(cells3[3], 'C', xmlDoc, { align: 'center', sizePt: 8 });
    if (cells3[4]) setCellText(cells3[4], comp.medidas['C'] || '', xmlDoc, { align: 'center', sizePt: 9 });
  }

  // R4: Longitud bruñida (D)
  if (rows.length > 4) {
    const cells4 = getDirectCells(rows[4]);
    if (cells4[2]) setCellText(cells4[2], 'Longitud bruñida:', xmlDoc, { sizePt: 8 });
    if (cells4[3]) setCellText(cells4[3], 'D', xmlDoc, { align: 'center', sizePt: 8 });
    if (cells4[4]) setCellText(cells4[4], comp.medidas['D'] || '', xmlDoc, { align: 'center', sizePt: 9 });
  }

  // R5: Longitud Total (E)
  if (rows.length > 5) {
    const cells5 = getDirectCells(rows[5]);
    if (cells5[2]) setCellText(cells5[2], 'Longitud Total:', xmlDoc, { sizePt: 8 });
    if (cells5[3]) setCellText(cells5[3], 'E', xmlDoc, { align: 'center', sizePt: 8 });
    if (cells5[4]) setCellText(cells5[4], comp.medidas['E'] || '', xmlDoc, { align: 'center', sizePt: 9 });
  }

  // R6: Espesor de Cr / Dureza
  if (rows.length > 6) {
    const cells6 = getDirectCells(rows[6]);
    if (cells6[2]) setCellText(cells6[2], 'Espesor Cr / Dureza:', xmlDoc, { sizePt: 8 });
    if (cells6[3]) setCellText(cells6[3], '', xmlDoc);
    const crDur = [comp.medidas['espesor_cr'], comp.medidas['dureza']].filter(Boolean).join(' / ');
    if (cells6[4]) setCellText(cells6[4], crDur, xmlDoc, { align: 'center', sizePt: 8 });
  }

  // R7: Diámetros Exteriores (A) e Interiores (B)
  if (rows.length > 7) {
    const cells7 = getDirectCells(rows[7]);
    if (cells7[0]) setCellText(cells7[0], 'Ø Ext. / Int.:', xmlDoc, { sizePt: 8 });
    if (cells7[1]) setCellText(cells7[1], 'A', xmlDoc, { align: 'center', sizePt: 8 });
    const valA = comp.medidas['A'] || comp.medidas['A_1'] || '';
    if (cells7[2]) setCellText(cells7[2], valA, xmlDoc, { align: 'center', sizePt: 9 });
    if (cells7[3]) setCellText(cells7[3], '', xmlDoc);
    if (cells7[4]) setCellText(cells7[4], '', xmlDoc);

    if (cells7[5]) setCellText(cells7[5], 'B', xmlDoc, { align: 'center', sizePt: 8 });
    const valB = comp.medidas['B'] || comp.medidas['B_1'] || '';
    if (cells7[6]) setCellText(cells7[6], valB, xmlDoc, { align: 'center', sizePt: 9 });
    if (cells7[7]) setCellText(cells7[7], '', xmlDoc);
    if (cells7[8]) setCellText(cells7[8], '', xmlDoc);
  }

  // R8: Diámetro de sellado
  if (rows.length > 8) {
    const cells8 = getDirectCells(rows[8]);
    if (cells8[0]) setCellText(cells8[0], 'Diámetro de sellado:', xmlDoc, { sizePt: 8 });
    if (cells8[1]) setCellText(cells8[1], '', xmlDoc);
    if (cells8[2]) setCellText(cells8[2], comp.medidas['diametro_sellado'] || '', xmlDoc, { align: 'center', sizePt: 9 });
  }

  // R10: Flexión
  if (rows.length > 10) {
    const cells10 = getDirectCells(rows[10]);
    if (cells10[0]) setCellText(cells10[0], 'Flexión:', xmlDoc, { sizePt: 8 });
    if (cells10[1]) setCellText(cells10[1], comp.medidas['flexion_1'] || '', xmlDoc, { align: 'center', sizePt: 9 });
    if (cells10[3]) setCellText(cells10[3], '', xmlDoc);
    if (cells10[4]) setCellText(cells10[4], '', xmlDoc);
  }
}

export async function generateHpiDocxClient(
  evaluation: Evaluation,
  templateUrl?: string
): Promise<Blob> {
  // 1. Cargar la plantilla oficial desde frontend/public/
  const baseUrl = import.meta.env.BASE_URL || '/';
  const finalUrl = templateUrl || `${baseUrl.endsWith('/') ? baseUrl : baseUrl + '/'}HPI-OP-F004_plantilla_oficial.docx`;
  const response = await fetch(finalUrl);
  if (!response.ok) {
    throw new Error(`No se pudo cargar la plantilla Word desde ${finalUrl}`);
  }
  const templateArrayBuffer = await response.arrayBuffer();

  // 2. Abrir el archivo .docx con PizZip
  const zip = new PizZip(templateArrayBuffer);

  // 3. Parsear document.xml y document.xml.rels con DOMParser nativo
  const docXmlStr = zip.file('word/document.xml')?.asText();
  if (!docXmlStr) {
    throw new Error('La plantilla no contiene word/document.xml');
  }

  const relsXmlStr = zip.file('word/_rels/document.xml.rels')?.asText() || '';

  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(docXmlStr, 'application/xml');
  const relsDoc = parser.parseFromString(relsXmlStr, 'application/xml');

  // Gestor de relaciones de imágenes con namespace oficial de OpenXML Relationships
  let nextImgId = 100;
  const relsRoot = relsDoc.documentElement;

  const registerImage = (img: DecodedImage): string => {
    nextImgId++;
    const relId = `rIdImg_${nextImgId}`;
    const filename = `img_${nextImgId}.${img.ext}`;

    // 1. Guardar archivo binario en el ZIP
    zip.file(`word/media/${filename}`, img.buffer, { binary: true });

    // 2. Registrar Relationship en document.xml.rels con createElementNS oficial
    const relElem = relsDoc.createElementNS(REL_NS, 'Relationship');
    relElem.setAttribute('Id', relId);
    relElem.setAttribute('Type', 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/image');
    relElem.setAttribute('Target', `media/${filename}`);
    relsRoot.appendChild(relElem);

    return relId;
  };

  // Obtener estrictamente las 15 tablas de primer nivel (hijas directas de <w:body>)
  // para coincidir 1:1 con la estructura oficial (doc.tables en python-docx)
  const bodyElem = xmlDoc.getElementsByTagNameNS(W_NS, 'body')[0] || xmlDoc.getElementsByTagName('w:body')[0];
  const topTables: Element[] = [];
  if (bodyElem) {
    for (let i = 0; i < bodyElem.childNodes.length; i++) {
      const node = bodyElem.childNodes[i];
      if (node.nodeType === 1 && (node as Element).localName === 'tbl') {
        topTables.push(node as Element);
      }
    }
  }

  // =========================================================================
  // SECCIÓN 1, 2 y 3: TABLAS DE ENCABEZADO (topTables[0], [1], [2])
  // =========================================================================
  if (topTables.length > 0) {
    const t0 = topTables[0];
    const r0 = getDirectRows(t0);
    if (r0.length >= 4) {
      setCellText(getDirectCells(r0[1])[1], evaluation.cliente || '', xmlDoc);
      setCellText(getDirectCells(r0[1])[3], evaluation.ot || '', xmlDoc);
      setCellText(getDirectCells(r0[2])[1], evaluation.atencion || '', xmlDoc);
      setCellText(getDirectCells(r0[2])[3], evaluation.fecha || '', xmlDoc);
      setCellText(getDirectCells(r0[3])[1], evaluation.referencia || '', xmlDoc);
      setCellText(getDirectCells(r0[3])[3], evaluation.guia || '', xmlDoc);
    }
  }

  if (topTables.length > 1) {
    const t1 = topTables[1];
    const r1 = getDirectRows(t1);
    if (r1.length >= 5) {
      setCellText(getDirectCells(r1[1])[1], evaluation.descripcion || '', xmlDoc);
      setCellText(getDirectCells(r1[1])[3], evaluation.marca || '', xmlDoc);
      setCellText(getDirectCells(r1[2])[1], evaluation.modelo || '', xmlDoc);
      setCellText(getDirectCells(r1[2])[3], evaluation.serie || '', xmlDoc);
      setCellText(getDirectCells(r1[3])[1], evaluation.parte || '', xmlDoc);
      setCellText(getDirectCells(r1[3])[3], String(evaluation.horas || ''), xmlDoc);
      setCellText(getDirectCells(r1[4])[1], evaluation.aplicacion || '', xmlDoc);
    }
  }

  if (topTables.length > 2) {
    const t2 = topTables[2];
    const r2 = getDirectRows(t2);
    if (r2.length >= 4) {
      setCellText(getDirectCells(r2[1])[1], evaluation.maquinaDescripcion || '', xmlDoc);
      setCellText(getDirectCells(r2[1])[3], evaluation.maquinaMarca || '', xmlDoc);
      setCellText(getDirectCells(r2[2])[1], evaluation.maquinaModelo || '', xmlDoc);
      setCellText(getDirectCells(r2[2])[3], evaluation.maquinaSerie || '', xmlDoc);
      setCellText(getDirectCells(r2[3])[1], evaluation.referencia || '', xmlDoc);
      setCellText(getDirectCells(r2[3])[3], String(evaluation.horometro || ''), xmlDoc);
    }
  }

  // =========================================================================
  // SECCIÓN 4: RECEPCIÓN (topTables[4])
  // =========================================================================
  if (topTables.length > 4 && evaluation.recepcionFoto) {
    const recepImg = await processImageForDocx(evaluation.recepcionFoto.dataUrl);
    if (recepImg) {
      const relId = registerImage(recepImg);
      const t4 = topTables[4];
      const r4 = getDirectRows(t4);
      if (r4.length > 0) {
        const cell = getDirectCells(r4[0])[0];
        if (cell) {
          // Máximo 16 cm de ancho, 8.5 cm de alto sin deformar
          const maxW = 16.0;
          const maxH = 8.5;
          const ratio = recepImg.width / recepImg.height;
          let targetW = maxW;
          let targetH = maxW / ratio;
          if (targetH > maxH) {
            targetH = maxH;
            targetW = maxH * ratio;
          }
          setCellImage(cell, relId, nextImgId, targetW * CM_TO_EMU, targetH * CM_TO_EMU, xmlDoc);
        }
      }
    }
  }

  // =========================================================================
  // SECCIÓN 5: COMPONENTES EVALUADOS (topTables[6] a [10])
  // =========================================================================
  const compsEvaluados: ComponenteEvaluado[] = evaluation.componentesEvaluados && evaluation.componentesEvaluados.length > 0
    ? evaluation.componentesEvaluados
    : Object.entries(evaluation.componentes || {}).map(([tipo, info], idx) => ({
        id: `comp-${idx}`,
        tipo,
        categoria: 'Principales' as const,
        fotos: info.fotos || [],
        comentario: info.comentario || '',
        recomendacion: info.recomendacion || ''
      }));

  const tableCompIndices = [
    { keyPattern: 'cilindro', idx: 6, defaultName: 'CILINDRO / CAMISA' },
    { keyPattern: 'vástago', idx: 7, defaultName: 'VÁSTAGO' },
    { keyPattern: 'tapa', idx: 8, defaultName: 'TAPA PRINCIPAL' },
    { keyPattern: 'pistón', idx: 9, defaultName: 'PISTÓN' },
    { keyPattern: 'sello', idx: 10, defaultName: 'SELLOS Y REPUESTOS' }
  ];

  for (let cIdx = 0; cIdx < tableCompIndices.length; cIdx++) {
    const slot = tableCompIndices[cIdx];
    if (slot.idx >= topTables.length) continue;

    const tbl = topTables[slot.idx];
    const matchingComp = compsEvaluados.find(c => {
      const t = c.tipo.toLowerCase();
      if (slot.keyPattern === 'cilindro') return t.includes('cilindro') || t.includes('camisa');
      if (slot.keyPattern === 'vástago') return t.includes('vástago') || t.includes('vastago');
      if (slot.keyPattern === 'tapa') return t.includes('tapa');
      if (slot.keyPattern === 'pistón') return t.includes('pistón') || t.includes('piston') || t.includes('émbolo') || t.includes('embolo');
      if (slot.keyPattern === 'sello') return t.includes('sello') || t.includes('repuesto');
      return false;
    }) || compsEvaluados[cIdx]; // Fallback por índice

    if (!matchingComp) continue;

    const rows = getDirectRows(tbl);
    if (rows.length < 3) continue;

    // Fila 0: Título de la pieza (Texto blanco #FFFFFF, negrita Arial 10pt, sin quedar huérfano)
    setCantSplit(rows[0], xmlDoc);
    const titleCell = getDirectCells(rows[0])[0];
    if (titleCell) {
      const nombreCompleto = `${matchingComp.tipo.toUpperCase()}${matchingComp.posicion ? ` · ${matchingComp.posicion.toUpperCase()}` : ''}:`;
      setCellText(titleCell, nombreCompleto, xmlDoc, { bold: true, sizePt: 10, color: 'FFFFFF' });

      // keepNext para que el encabezado no quede al final de página sin sus fotos
      const titleP = titleCell.getElementsByTagName('w:p')[0];
      if (titleP) {
        let pPr = titleP.getElementsByTagName('w:pPr')[0];
        if (!pPr) {
          pPr = xmlDoc.createElementNS(W_NS, 'w:pPr');
          titleP.insertBefore(pPr, titleP.firstChild);
        }
        pPr.appendChild(xmlDoc.createElementNS(W_NS, 'w:keepNext'));
      }
    }

    // Fila 1: Plantilla de cuadrícula fotográfica (2 columnas)
    const photoRowTemplate = rows[1];
    const lastRow = rows[rows.length - 1]; // Celda final de comentarios/recomendaciones

    // Procesar fotos asignadas (máx 6)
    const rawFotos = matchingComp.fotos || [];
    const fotosProcesadas: DecodedImage[] = [];
    for (const f of rawFotos.slice(0, 6)) {
      const p = await processImageForDocx(f.dataUrl);
      if (p) fotosProcesadas.push(p);
    }

    const nFotos = fotosProcesadas.length;
    const nFilasFotos = Math.max(1, Math.ceil(nFotos / 2));

    // Si se requieren más de 1 fila de fotos, clonamos la fila plantilla
    const filasFotos: Element[] = [photoRowTemplate];
    for (let r = 1; r < nFilasFotos; r++) {
      const nuevaFila = photoRowTemplate.cloneNode(true) as Element;
      tbl.insertBefore(nuevaFila, lastRow);
      filasFotos.push(nuevaFila);
    }

    // Insertar fotografías en las celdas o dejarlas limpias preservando tcPr
    for (let slotIdx = 0; slotIdx < nFilasFotos * 2; slotIdx++) {
      const rIdx = Math.floor(slotIdx / 2);
      const cIdxInRow = slotIdx % 2;
      const targetRow = filasFotos[rIdx];
      const targetCells = getDirectCells(targetRow);
      const targetCell = targetCells[cIdxInRow];

      if (targetCell) {
        if (slotIdx < nFotos) {
          const img = fotosProcesadas[slotIdx];
          const relId = registerImage(img);

          // Escalamiento idéntico al generador Python (ancho máx 7.3 cm, alto máx 3.65 cm)
          const ratio = img.width / img.height;
          const targetW = Math.min(7.3, 3.65 * ratio);
          const targetH = targetW / ratio;

          setCellImage(targetCell, relId, nextImgId, targetW * CM_TO_EMU, targetH * CM_TO_EMU, xmlDoc);
        } else {
          clearCellContents(targetCell);
          const emptyP = xmlDoc.createElementNS(W_NS, 'w:p');
          targetCell.appendChild(emptyP);
        }
      }
    }

    // Asegurar cantSplit en cada fila de fotos
    filasFotos.forEach(r => setCantSplit(r, xmlDoc));

    // Rellenar comentarios y recomendaciones en la última fila preservando rigurosamente tcPr (gridSpan=2)
    setCantSplit(lastRow, xmlDoc);
    const commentCell = getDirectCells(lastRow)[0];
    if (commentCell) {
      clearCellContents(commentCell);

      // Párrafo 1: COMENTARIOS
      const pCom = xmlDoc.createElementNS(W_NS, 'w:p');
      const pPr1 = xmlDoc.createElementNS(W_NS, 'w:pPr');
      const sp1 = xmlDoc.createElementNS(W_NS, 'w:spacing');
      sp1.setAttributeNS(W_NS, 'w:before', '40');
      sp1.setAttributeNS(W_NS, 'w:after', '40');
      pPr1.appendChild(sp1);
      pCom.appendChild(pPr1);

      const rComBold = xmlDoc.createElementNS(W_NS, 'w:r');
      const rPrComBold = xmlDoc.createElementNS(W_NS, 'w:rPr');
      const f1 = xmlDoc.createElementNS(W_NS, 'w:rFonts');
      f1.setAttributeNS(W_NS, 'w:ascii', 'Arial');
      f1.setAttributeNS(W_NS, 'w:hAnsi', 'Arial');
      f1.setAttributeNS(W_NS, 'w:cs', 'Arial');
      rPrComBold.appendChild(f1);
      rPrComBold.appendChild(xmlDoc.createElementNS(W_NS, 'w:b'));
      const sz1 = xmlDoc.createElementNS(W_NS, 'w:sz');
      sz1.setAttributeNS(W_NS, 'w:val', '20');
      rPrComBold.appendChild(sz1);
      rComBold.appendChild(rPrComBold);

      const tComTitle = xmlDoc.createElementNS(W_NS, 'w:t');
      tComTitle.setAttribute('xml:space', 'preserve');
      tComTitle.textContent = 'COMENTARIOS: ';
      rComBold.appendChild(tComTitle);
      pCom.appendChild(rComBold);

      const rComVal = xmlDoc.createElementNS(W_NS, 'w:r');
      const rPrComVal = xmlDoc.createElementNS(W_NS, 'w:rPr');
      const f2 = xmlDoc.createElementNS(W_NS, 'w:rFonts');
      f2.setAttributeNS(W_NS, 'w:ascii', 'Arial');
      f2.setAttributeNS(W_NS, 'w:hAnsi', 'Arial');
      f2.setAttributeNS(W_NS, 'w:cs', 'Arial');
      rPrComVal.appendChild(f2);
      const sz2 = xmlDoc.createElementNS(W_NS, 'w:sz');
      sz2.setAttributeNS(W_NS, 'w:val', '20');
      rPrComVal.appendChild(sz2);
      rComVal.appendChild(rPrComVal);

      const tComVal = xmlDoc.createElementNS(W_NS, 'w:t');
      tComVal.setAttribute('xml:space', 'preserve');
      tComVal.textContent = matchingComp.comentario || 'Sin observaciones registradas.';
      rComVal.appendChild(tComVal);
      pCom.appendChild(rComVal);

      commentCell.appendChild(pCom);

      // Párrafo 2: RECOMENDACIONES
      const pRec = xmlDoc.createElementNS(W_NS, 'w:p');
      const pPrRec = xmlDoc.createElementNS(W_NS, 'w:pPr');
      const sp2 = xmlDoc.createElementNS(W_NS, 'w:spacing');
      sp2.setAttributeNS(W_NS, 'w:before', '40');
      sp2.setAttributeNS(W_NS, 'w:after', '40');
      pPrRec.appendChild(sp2);
      pRec.appendChild(pPrRec);

      const rRecBold = xmlDoc.createElementNS(W_NS, 'w:r');
      const rPrRecBold = xmlDoc.createElementNS(W_NS, 'w:rPr');
      const f3 = xmlDoc.createElementNS(W_NS, 'w:rFonts');
      f3.setAttributeNS(W_NS, 'w:ascii', 'Arial');
      f3.setAttributeNS(W_NS, 'w:hAnsi', 'Arial');
      f3.setAttributeNS(W_NS, 'w:cs', 'Arial');
      rPrRecBold.appendChild(f3);
      rPrRecBold.appendChild(xmlDoc.createElementNS(W_NS, 'w:b'));
      const sz3 = xmlDoc.createElementNS(W_NS, 'w:sz');
      sz3.setAttributeNS(W_NS, 'w:val', '20');
      rPrRecBold.appendChild(sz3);
      rRecBold.appendChild(rPrRecBold);

      const tRecTitle = xmlDoc.createElementNS(W_NS, 'w:t');
      tRecTitle.setAttribute('xml:space', 'preserve');
      tRecTitle.textContent = 'RECOMENDACIONES: ';
      rRecBold.appendChild(tRecTitle);
      pRec.appendChild(rRecBold);

      const rRecVal = xmlDoc.createElementNS(W_NS, 'w:r');
      const rPrRecVal = xmlDoc.createElementNS(W_NS, 'w:rPr');
      const f4 = xmlDoc.createElementNS(W_NS, 'w:rFonts');
      f4.setAttributeNS(W_NS, 'w:ascii', 'Arial');
      f4.setAttributeNS(W_NS, 'w:hAnsi', 'Arial');
      f4.setAttributeNS(W_NS, 'w:cs', 'Arial');
      rPrRecVal.appendChild(f4);
      const sz4 = xmlDoc.createElementNS(W_NS, 'w:sz');
      sz4.setAttributeNS(W_NS, 'w:val', '20');
      rPrRecVal.appendChild(sz4);
      rRecVal.appendChild(rPrRecVal);

      const tRecVal = xmlDoc.createElementNS(W_NS, 'w:t');
      tRecVal.setAttribute('xml:space', 'preserve');
      tRecVal.textContent = matchingComp.recomendacion || 'Sin recomendaciones registradas.';
      rRecVal.appendChild(tRecVal);
      pRec.appendChild(rRecVal);

      commentCell.appendChild(pRec);
    }
  }

  
  // =========================================================================
  // SECCIÓN 6: CONTROL DIMENSIONAL (topTables[11])
  // =========================================================================
  if (topTables.length > 11) {
    const t11 = topTables[11];
    const t11Rows = getDirectRows(t11);

    if (t11Rows.length >= 4) {
      // 1. Cabecera principal de la sección (Fila 0: "CONTROL DIMENCIONAL")
      setCantSplit(t11Rows[0], xmlDoc);
      setTblHeader(t11Rows[0], xmlDoc);

      // 2. Extraer plantillas de filas y subtablas oficiales
      const rowTplFull = t11Rows[1].cloneNode(true) as Element;
      const rowTplPair = t11Rows[3].cloneNode(true) as Element;

      const cell0_r1 = getDirectCells(t11Rows[1])[0];
      const tplCamisa = (findFirstTable(cell0_r1) || cell0_r1.getElementsByTagName('w:tbl')[0])?.cloneNode(true) as Element;

      const cell0_r2 = getDirectCells(t11Rows[2])[0];
      const tplVastago = (findFirstTable(cell0_r2) || cell0_r2.getElementsByTagName('w:tbl')[0])?.cloneNode(true) as Element;

      const cell0_r3 = getDirectCells(t11Rows[3])[0];
      const tplTapa = (findFirstTable(cell0_r3) || cell0_r3.getElementsByTagName('w:tbl')[0])?.cloneNode(true) as Element;

      const cell1_r3 = getDirectCells(t11Rows[3])[1];
      const tplPiston = (findFirstTable(cell1_r3) || cell1_r3.getElementsByTagName('w:tbl')[0])?.cloneNode(true) as Element;

      // 3. Obtener componentes dimensionales (o inicializar por defecto con retrocompatibilidad)
      const componentesDim: ComponenteDimensional[] = evaluation.componentesDimensionales && evaluation.componentesDimensionales.length > 0
        ? evaluation.componentesDimensionales
        : inicializarComponentesDimensionales(evaluation);

      // 4. Precargar diagrama de cuerpo_intermedio si existe alguno
      let cuerpoIntermedioDecoded: DecodedImage | null = null;
      const hasCuerpoIntermedio = componentesDim.some(c => c.plantilla === 'cuerpo_intermedio');
      if (hasCuerpoIntermedio) {
        try {
          const imgUrl = `${baseUrl.endsWith('/') ? baseUrl : baseUrl + '/'}diagramas/cuerpo_intermedio.png`;
          const resp = await fetch(imgUrl);
          if (resp.ok) {
            const blob = await resp.blob();
            const reader = new FileReader();
            const dataUrl = await new Promise<string>((resolve) => {
              reader.onload = () => resolve(reader.result as string);
              reader.readAsDataURL(blob);
            });
            cuerpoIntermedioDecoded = await processImageForDocx(dataUrl);
          }
        } catch (err) {
          console.warn('[DocxClient] No se pudo precargar diagrama cuerpo_intermedio:', err);
        }
      }

      // 5. Limpiar filas previas de t11 después de la cabecera (filas 1 en adelante)
      for (let r = t11Rows.length - 1; r >= 1; r--) {
        t11.removeChild(t11Rows[r]);
      }

      // 6. Separar componentes en:
      //    - Componentes Anchos (Camisa, Cuerpo Intermedio, Vástago) -> fila completa
      //    - Componentes Compactos (Tapa, Pistón) -> pares de 2 columnas
      const wideComps = componentesDim.filter(c => c.plantilla === 'camisa' || c.plantilla === 'vastago' || c.plantilla === 'cuerpo_intermedio');
      const compactComps = componentesDim.filter(c => c.plantilla === 'tapa' || c.plantilla === 'piston');

      // Helper para insertar tabla en celda de forma segura con w:p final
      const insertTableIntoCell = (targetCell: Element, subTable: Element) => {
        clearCellContents(targetCell);
        targetCell.appendChild(subTable);
        const trailingP = xmlDoc.createElementNS(W_NS, 'w:p');
        const pPr = xmlDoc.createElementNS(W_NS, 'w:pPr');
        const sp = xmlDoc.createElementNS(W_NS, 'w:spacing');
        sp.setAttributeNS(W_NS, 'w:before', '0');
        sp.setAttributeNS(W_NS, 'w:after', '0');
        pPr.appendChild(sp);
        trailingP.appendChild(pPr);
        targetCell.appendChild(trailingP);
      };

      // 7. Renderizar Componentes Anchos
      for (const comp of wideComps) {
        const newRow = rowTplFull.cloneNode(true) as Element;
        setCantSplit(newRow, xmlDoc);
        const targetCell = getDirectCells(newRow)[0];
        if (!targetCell) continue;

        let populatedTable: Element | null = null;
        if (comp.plantilla === 'camisa' && tplCamisa) {
          populatedTable = tplCamisa.cloneNode(true) as Element;
          populateCamisaDocxTable(populatedTable, comp, xmlDoc);
        } else if (comp.plantilla === 'vastago' && tplVastago) {
          populatedTable = tplVastago.cloneNode(true) as Element;
          populateVastagoDocxTable(populatedTable, comp, xmlDoc);
        } else if (comp.plantilla === 'cuerpo_intermedio' && tplCamisa) {
          populatedTable = tplCamisa.cloneNode(true) as Element;
          populateCuerpoIntermedioDocxTable(
            populatedTable,
            comp,
            xmlDoc,
            cuerpoIntermedioDecoded,
            registerImage,
            nextImgId++
          );
        }

        if (populatedTable) {
          insertTableIntoCell(targetCell, populatedTable);
          t11.appendChild(newRow);
        }
      }

      // 8. Renderizar Componentes Compactos (Tapa / Pistón) emparejados en 2 columnas
      for (let i = 0; i < compactComps.length; i += 2) {
        const compA = compactComps[i];
        const compB = compactComps[i + 1];

        const pairRow = rowTplPair.cloneNode(true) as Element;
        setCantSplit(pairRow, xmlDoc);
        const pairCells = getDirectCells(pairRow);
        if (pairCells.length < 2) continue;

        // Celda A (Izquierda)
        let tableA: Element | null = null;
        if (compA.plantilla === 'tapa' && tplTapa) {
          tableA = tplTapa.cloneNode(true) as Element;
          populateTapaDocxTable(tableA, compA, xmlDoc);
        } else if (compA.plantilla === 'piston' && tplPiston) {
          tableA = tplPiston.cloneNode(true) as Element;
          populatePistonDocxTable(tableA, compA, xmlDoc);
        }
        if (tableA) {
          insertTableIntoCell(pairCells[0], tableA);
        }

        // Celda B (Derecha)
        if (compB) {
          let tableB: Element | null = null;
          if (compB.plantilla === 'tapa' && tplTapa) {
            tableB = tplTapa.cloneNode(true) as Element;
            populateTapaDocxTable(tableB, compB, xmlDoc);
          } else if (compB.plantilla === 'piston' && tplPiston) {
            tableB = tplPiston.cloneNode(true) as Element;
            populatePistonDocxTable(tableB, compB, xmlDoc);
          }
          if (tableB) {
            insertTableIntoCell(pairCells[1], tableB);
          }
        } else {
          // Celda derecha vacía
          clearCellContents(pairCells[1]);
          const emptyP = xmlDoc.createElementNS(W_NS, 'w:p');
          pairCells[1].appendChild(emptyP);
        }

        t11.appendChild(pairRow);
      }
    }
  }

  // =========================================================================
  // SECCIÓN 7: LISTADO DE REPUESTOS (topTables[12], tabla anidada en cell(1, 0))
  // =========================================================================
  if (topTables.length > 12) {
    const outerSparesTable = topTables[12];
    const nestedSparesTable = outerSparesTable.getElementsByTagName('w:tbl')[0];

    if (nestedSparesTable) {
      const sRows = getDirectRows(nestedSparesTable);
      if (sRows.length > 0) {
        const headerRow = sRows[0];
        setTblHeader(headerRow, xmlDoc);
        setCantSplit(headerRow, xmlDoc);

        const modelRow = sRows.length > 1 ? sRows[1] : null;

        // Limpiar filas previas de datos después de la cabecera
        for (let r = sRows.length - 1; r >= 1; r--) {
          nestedSparesTable.removeChild(sRows[r]);
        }

        const sparesList = evaluation.repuestos || [];
        if (sparesList.length > 0 && modelRow) {
          sparesList.forEach((s, idx) => {
            const newRow = modelRow.cloneNode(true) as Element;
            setCantSplit(newRow, xmlDoc);
            const cells = getDirectCells(newRow);

            if (cells.length >= 4) {
              setCellText(cells[0], String(idx + 1), xmlDoc, { align: 'center', sizePt: 10 });
              setCellText(cells[1], s.descripcion || '', xmlDoc, { align: 'left', sizePt: 10 });
              setCellText(cells[2], s.np || '', xmlDoc, { align: 'left', sizePt: 10 });
              setCellText(cells[3], String(s.cantidad || '1'), xmlDoc, { align: 'center', sizePt: 10 });
            }

            nestedSparesTable.appendChild(newRow);
          });
        } else if (modelRow) {
          const emptyRow = modelRow.cloneNode(true) as Element;
          setCantSplit(emptyRow, xmlDoc);
          const cells = getDirectCells(emptyRow);
          cells.forEach(c => clearCellContents(c));
          nestedSparesTable.appendChild(emptyRow);
        }
      }
    }
  }

  // =========================================================================
  // SECCIÓN 8: MAQUINADOS Y RECUPERACIONES (topTables[13])
  // =========================================================================
  if (topTables.length > 13) {
    const worksTable = topTables[13];
    const wRows = getDirectRows(worksTable);
    if (wRows.length > 1) {
      setCantSplit(wRows[0], xmlDoc);
      setCantSplit(wRows[1], xmlDoc);
      const cell = getDirectCells(wRows[1])[0];
      if (cell) {
        clearCellContents(cell);
        const works = evaluation.trabajos || [];
        if (works.length > 0) {
          works.forEach(w => {
            if (String(w).trim()) {
              const p = xmlDoc.createElementNS(W_NS, 'w:p');
              const pPr = xmlDoc.createElementNS(W_NS, 'w:pPr');
              const sp = xmlDoc.createElementNS(W_NS, 'w:spacing');
              sp.setAttributeNS(W_NS, 'w:before', '30');
              sp.setAttributeNS(W_NS, 'w:after', '30');
              pPr.appendChild(sp);
              p.appendChild(pPr);

              const r = xmlDoc.createElementNS(W_NS, 'w:r');
              const rPr = xmlDoc.createElementNS(W_NS, 'w:rPr');
              const f = xmlDoc.createElementNS(W_NS, 'w:rFonts');
              f.setAttributeNS(W_NS, 'w:ascii', 'Arial');
              f.setAttributeNS(W_NS, 'w:hAnsi', 'Arial');
              f.setAttributeNS(W_NS, 'w:cs', 'Arial');
              rPr.appendChild(f);
              const sz = xmlDoc.createElementNS(W_NS, 'w:sz');
              sz.setAttributeNS(W_NS, 'w:val', '20');
              rPr.appendChild(sz);
              r.appendChild(rPr);

              const t = xmlDoc.createElementNS(W_NS, 'w:t');
              t.setAttribute('xml:space', 'preserve');
              t.textContent = `•  ${String(w).trim()}`;
              r.appendChild(t);
              p.appendChild(r);
              cell.appendChild(p);
            }
          });
        } else {
          setCellText(cell, 'No se requieren trabajos de mecanizado ni recuperación para esta orden.', xmlDoc);
        }
      }
    }
  }

  // =========================================================================
  // SECCIÓN 9: CONCLUSIONES (topTables[14])
  // =========================================================================
  if (topTables.length > 14) {
    const conclTable = topTables[14];
    const cRows = getDirectRows(conclTable);
    if (cRows.length > 1) {
      setCantSplit(cRows[0], xmlDoc);
      setCantSplit(cRows[1], xmlDoc);
      const cell = getDirectCells(cRows[1])[0];
      if (cell) {
        clearCellContents(cell);
        const conclusions = evaluation.conclusiones || [];
        if (conclusions.length > 0) {
          conclusions.forEach(c => {
            if (String(c).trim()) {
              const p = xmlDoc.createElementNS(W_NS, 'w:p');
              const pPr = xmlDoc.createElementNS(W_NS, 'w:pPr');
              const sp = xmlDoc.createElementNS(W_NS, 'w:spacing');
              sp.setAttributeNS(W_NS, 'w:before', '30');
              sp.setAttributeNS(W_NS, 'w:after', '30');
              pPr.appendChild(sp);
              p.appendChild(pPr);

              const r = xmlDoc.createElementNS(W_NS, 'w:r');
              const rPr = xmlDoc.createElementNS(W_NS, 'w:rPr');
              const f = xmlDoc.createElementNS(W_NS, 'w:rFonts');
              f.setAttributeNS(W_NS, 'w:ascii', 'Arial');
              f.setAttributeNS(W_NS, 'w:hAnsi', 'Arial');
              f.setAttributeNS(W_NS, 'w:cs', 'Arial');
              rPr.appendChild(f);
              const sz = xmlDoc.createElementNS(W_NS, 'w:sz');
              sz.setAttributeNS(W_NS, 'w:val', '20');
              rPr.appendChild(sz);
              r.appendChild(rPr);

              const t = xmlDoc.createElementNS(W_NS, 'w:t');
              t.setAttribute('xml:space', 'preserve');
              t.textContent = `•  ${String(c).trim()}`;
              r.appendChild(t);
              p.appendChild(r);
              cell.appendChild(p);
            }
          });
        } else {
          setCellText(cell, 'El componente se encuentra conforme para su ensamblaje y prueba hidrostática.', xmlDoc);
        }
      }
    }
  }

  // =========================================================================
  // BLOQUE DE FIRMA (POC-12): keepTogether para no dividir la firma
  // =========================================================================
  const allPs = xmlDoc.getElementsByTagName('w:p');
  for (let pIdx = 0; pIdx < allPs.length; pIdx++) {
    const pNode = allPs[pIdx];
    if (pNode.textContent?.includes('Ing. Henry Pala Reyes')) {
      let pPr: Element | null = null;
      for (let c = 0; c < pNode.childNodes.length; c++) {
        if ((pNode.childNodes[c] as Element).localName === 'pPr') {
          pPr = pNode.childNodes[c] as Element;
          break;
        }
      }
      if (!pPr) {
        pPr = xmlDoc.createElementNS(W_NS, 'w:pPr');
        pNode.insertBefore(pPr, pNode.firstChild);
      }
      pPr.appendChild(xmlDoc.createElementNS(W_NS, 'w:keepTogether'));
      pPr.appendChild(xmlDoc.createElementNS(W_NS, 'w:keepNext'));
      break;
    }
  }

  // =========================================================================
  // SERIALIZAR Y EMPAQUETAR EL NUEVO DOCX
  // =========================================================================
  const serializer = new XMLSerializer();
  const updatedDocXml = serializer.serializeToString(xmlDoc);
  let updatedRelsXml = serializer.serializeToString(relsDoc);

  // Garantizar que no exista xmlns="" en rels
  updatedRelsXml = updatedRelsXml.replace(/\sxmlns=""/g, '');

  zip.file('word/document.xml', updatedDocXml);
  zip.file('word/_rels/document.xml.rels', updatedRelsXml);

  // Asegurar tipos MIME en [Content_Types].xml
  const contentTypesXmlStr = zip.file('[Content_Types].xml')?.asText();
  if (contentTypesXmlStr && !contentTypesXmlStr.includes('Extension="png"')) {
    const updatedCT = contentTypesXmlStr.replace(
      '</Types>',
      '<Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/></Types>'
    );
    zip.file('[Content_Types].xml', updatedCT);
  }

  // Generar Blob final del archivo Word
  const outputBytes = zip.generate({ type: 'uint8array' });
  return new Blob([outputBytes as Uint8Array<ArrayBuffer>], {
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  });
}

/**
 * Dispara la descarga del archivo Blob generado en el navegador del usuario
 */
export function triggerDocxDownload(blob: Blob, filename: string): void {
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.URL.revokeObjectURL(url);
}
