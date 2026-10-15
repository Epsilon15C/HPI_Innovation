"""
HPI Manufacturing — Generador Documental Oficial
Basado en la plantilla oficial HPI-OP-F004 y en las decisiones confirmadas
de las pruebas de concepto POC-03, POC-10, POC-11 y POC-12.

Uso:
  python generate_report.py [--template PLANTILLA.docx] [--output SALIDA.docx] [--payload DATOS.json]
"""

import sys
import json
import base64
import io
import argparse
from pathlib import Path
from copy import deepcopy
from math import ceil
from PIL import Image

import docx
from docx import Document
from docx.shared import Cm, Pt
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.table import _Row


def set_arial_run(run, size_pt=10, bold=False, italic=False):
    """Aplica tipografía Arial estrictamente en todos los atributos de Word."""
    run.font.name = 'Arial'
    run.font.size = Pt(size_pt)
    run.bold = bold
    run.italic = italic
    rpr = run._element.get_or_add_rPr()
    fonts = rpr.rFonts
    if fonts is None:
        fonts = OxmlElement('w:rFonts')
        rpr.insert(0, fonts)
    for attr in ('ascii', 'hAnsi', 'eastAsia', 'cs'):
        fonts.set(qn('w:' + attr), 'Arial')


def set_cant_split(row):
    """Evita que una fila de tabla se divida entre dos páginas."""
    pr = row._tr.get_or_add_trPr()
    if pr.find(qn('w:cantSplit')) is None:
        pr.append(OxmlElement('w:cantSplit'))


def resolve_image_file(image_input, temp_dir):
    """
    Resuelve una imagen a partir de una ruta de archivo o de un Data URL (base64).
    Retorna la ruta física del archivo para docx.
    """
    if not image_input:
        return None

    # Si es Data URL en Base64
    if isinstance(image_input, str) and image_input.startswith('data:image/'):
        header, b64_data = image_input.split(',', 1)
        ext = 'png' if 'png' in header else 'jpg'
        temp_path = temp_dir / f"temp_{abs(hash(image_input)) % 10000000}.{ext}"
        with open(temp_path, 'wb') as f:
            f.write(base64.b64decode(b64_data))
        return temp_path

    p = Path(image_input)
    if p.exists():
        return p

    return None


def populate_header_tables(doc, p):
    """Rellena tablas 0, 1 y 2 (Datos Generales, Componente, Máquina) preservando firmas fijas."""
    # Tabla 0: Datos Generales
    t0 = doc.tables[0]
    def fill_cell(cell, text):
        cell.text = ''
        p_elem = cell.paragraphs[0]
        p_elem.alignment = WD_ALIGN_PARAGRAPH.LEFT
        set_arial_run(p_elem.add_run(str(text or '')))

    fill_cell(t0.cell(1, 1), p.get('cliente', ''))
    fill_cell(t0.cell(1, 3), p.get('ot', ''))
    fill_cell(t0.cell(2, 1), p.get('atencion', ''))
    fill_cell(t0.cell(2, 3), p.get('fecha', ''))
    fill_cell(t0.cell(3, 1), p.get('referencia', ''))
    fill_cell(t0.cell(3, 3), p.get('guia', ''))
    # Filas 4, 5, 6 son firmas fijas originales (Mestanza / Basilio) - Se mantienen intactas.

    # Tabla 1: Datos del Componente
    t1 = doc.tables[1]
    fill_cell(t1.cell(1, 1), p.get('descripcion', ''))
    fill_cell(t1.cell(1, 3), p.get('marca', ''))
    fill_cell(t1.cell(2, 1), p.get('modelo', ''))
    fill_cell(t1.cell(2, 3), p.get('serie', ''))
    fill_cell(t1.cell(3, 1), p.get('parte', ''))
    fill_cell(t1.cell(3, 3), p.get('horas', ''))
    fill_cell(t1.cell(4, 1), p.get('aplicacion', ''))

    # Tabla 2: Datos de la Máquina
    t2 = doc.tables[2]
    fill_cell(t2.cell(1, 1), p.get('maquinaDescripcion', ''))
    fill_cell(t2.cell(1, 3), p.get('maquinaMarca', ''))
    fill_cell(t2.cell(2, 1), p.get('maquinaModelo', ''))
    fill_cell(t2.cell(2, 3), p.get('maquinaSerie', ''))
    fill_cell(t2.cell(3, 1), p.get('referencia', ''))
    fill_cell(t2.cell(3, 3), p.get('horometro', ''))


def populate_reception(doc, photo_input, temp_dir):
    """Inserta fotografía obligatoria en la sección 4: Recepción (Tabla 4)."""
    img_path = resolve_image_file(photo_input, temp_dir)
    if not img_path:
        return

    t4 = doc.tables[4]
    cell = t4.cell(0, 0)
    cell.text = ''
    p = cell.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER

    with Image.open(img_path) as im:
        w, h = im.size
        # Máximo ancho 16 cm, altura máx 8.5 cm sin deformar
        max_w, max_h = 16.0, 8.5
        ratio = w / h
        if (max_h * ratio) <= max_w:
            target_cm = min(max_w, max_h * ratio)
        else:
            target_cm = max_w
        p.add_run().add_picture(str(img_path), width=Cm(target_cm))


def set_component_photos(table, photo_paths):
    """
    Inserta de 2 a 6 fotos en filas de dos columnas dentro de la tabla oficial del componente.
    Regla aprobada: 2 fotos -> 1 fila; 3 o 4 fotos -> 2 filas; 5 o 6 fotos -> 3 filas.
    """
    n = len(photo_paths)
    if n < 1:
        return

    num_rows = ceil(n / 2)
    original_row = table.rows[1]._tr

    # Añadir filas necesarias para albergar las fotos en parejas
    for _ in range(num_rows - 1):
        original_row.addnext(deepcopy(original_row))

    for j, path in enumerate(photo_paths):
        row_idx = 1 + (j // 2)
        col_idx = j % 2
        cell = table.rows[row_idx].cells[col_idx]
        cell.text = ''
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER

        if path and Path(path).exists():
            with Image.open(path) as im:
                w, h = im.size
                cm = min(7.3, 3.65 * (w / h))
                p.add_run().add_picture(str(path), width=Cm(cm))

    # Si hay celda impar vacía, dejarla limpia
    for j in range(n, num_rows * 2):
        row_idx = 1 + (j // 2)
        col_idx = j % 2
        table.rows[row_idx].cells[col_idx].text = ''

    # Asegurar que ninguna fila fotográfica se divida entre páginas
    for r in table.rows[1:1 + num_rows]:
        set_cant_split(r)


def populate_component_sections(doc, components_data, temp_dir):
    """Rellena las 5 secciones de componentes (tablas 6 a 10)."""
    comp_map = [
        ('Cilindro', 6),
        ('Vástago', 7),
        ('Tapa principal', 8),
        ('Pistón', 9),
        ('Sellos y repuestos', 10)
    ]

    for name, tbl_idx in comp_map:
        c_info = components_data.get(name, {})
        tbl = doc.tables[tbl_idx]

        # 1. Extraer rutas de imágenes
        raw_photos = c_info.get('fotos', [])
        photo_paths = []
        for ph in raw_photos:
            data = ph.get('dataUrl', ph) if isinstance(ph, dict) else ph
            p = resolve_image_file(data, temp_dir)
            if p:
                photo_paths.append(p)

        if photo_paths:
            set_component_photos(tbl, photo_paths[:6])

        # 2. Comentarios y Recomendaciones en la última fila
        last_row = tbl.rows[-1]
        comentario = c_info.get('comentario', '')
        recomendacion = c_info.get('recomendacion', '')

        cell_text = last_row.cells[0]
        cell_text.text = ''
        p1 = cell_text.paragraphs[0]
        r1_title = p1.add_run('COMENTARIOS: ')
        set_arial_run(r1_title, 10, bold=True)
        r1_val = p1.add_run(comentario)
        set_arial_run(r1_val, 10)

        p2 = cell_text.add_paragraph()
        r2_title = p2.add_run('RECOMENDACIONES: ')
        set_arial_run(r2_title, 10, bold=True)
        r2_val = p2.add_run(recomendacion)
        set_arial_run(r2_val, 10)


def populate_spares_table(doc, spares_list):
    """
    Rellena la tabla anidada oficial de repuestos (4 columnas: ITEM, DESCRIPCIÓN, N/P, CANT).
    Aplica repetidor de cabecera w:tblHeader y cantSplit según POC-06/POC-10.
    """
    if not spares_list:
        return

    outer = doc.tables[12]
    nested = outer.cell(1, 0).tables[0]

    # La fila 0 es la cabecera oficial ['ITEM', 'DESCRIPCION', 'N/P', 'CANT.']
    hdr_row = nested.rows[0]
    trPr = hdr_row._tr.get_or_add_trPr()
    if trPr.find(qn('w:tblHeader')) is None:
        hdr = OxmlElement('w:tblHeader')
        hdr.set(qn('w:val'), 'true')
        trPr.append(hdr)

    # Eliminar filas vacías iniciales después de la cabecera
    while len(nested.rows) > 1:
        nested._tbl.remove(nested.rows[1]._tr)

    # Insertar filas de repuestos
    for idx, s in enumerate(spares_list, start=1):
        row = nested.add_row()
        set_cant_split(row)

        desc = s.get('descripcion', '')
        np = s.get('np', '')
        cant = str(s.get('cantidad', '1'))

        vals = [str(idx), desc, np, cant]
        for col_i, val in enumerate(vals):
            c = row.cells[col_i]
            c.text = ''
            p = c.paragraphs[0]
            if col_i in (0, 3):
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            else:
                p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            set_arial_run(p.add_run(val), 10)


def populate_recovery_and_conclusions(doc, works, conclusions):
    """Rellena secciones 8 (Maquinados) y 9 (Conclusiones)."""
    # Tabla 13: Maquinados y recuperaciones
    if works:
        cell13 = doc.tables[13].cell(1, 0)
        cell13.text = ''
        for w in works:
            if str(w).strip():
                p = cell13.add_paragraph()
                set_arial_run(p.add_run(f"•  {str(w).strip()}"), 10)

    # Tabla 14: Conclusiones
    if conclusions:
        cell14 = doc.tables[14].cell(1, 0)
        cell14.text = ''
        for c in conclusions:
            if str(c).strip():
                p = cell14.add_paragraph()
                set_arial_run(p.add_run(f"•  {str(c).strip()}"), 10)


def lock_signature(doc):
    """
    Decisión POC-12: Unifica el nombre y cargo del firmante en un único párrafo
    indivisible con salto duro (add_break) y keep_together=True para que nunca
    se separen el nombre y el cargo entre páginas.
    """
    try:
        name_p = next(p for p in doc.paragraphs if 'Ing. Henry Pala Reyes' in p.text)
        title_p = next(p for p in doc.paragraphs if 'Jefe de Operaciones' in p.text)
    except StopIteration:
        return

    name_p.add_run().add_break()
    for r in title_p.runs:
        nr = name_p.add_run(r.text)
        nr.bold = r.bold
        nr.italic = r.italic
        if r.font.size:
            nr.font.size = r.font.size
        if r.font.name:
            nr.font.name = r.font.name

    # Remover el párrafo separado del cargo
    title_p._p.getparent().remove(title_p._p)
    name_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    name_p.paragraph_format.keep_together = True
    name_p.paragraph_format.keep_with_next = False


def generate_hpi_docx(template_path, output_path, payload, temp_dir=None):
    """Función principal de generación DOCX a partir de la plantilla y payload JSON."""
    if temp_dir is None:
        temp_dir = Path(output_path).parent / 'temp_img'
    temp_dir.mkdir(parents=True, exist_ok=True)

    doc = Document(str(template_path))

    # 1. Cabeceras generales
    populate_header_tables(doc, payload)

    # 2. Recepción (foto obligatoria D-HPI-028)
    recep_foto = payload.get('recepcionFoto')
    if recep_foto:
        populate_reception(doc, recep_foto, temp_dir)

    # 3. Componentes hidráulicos (2 a 6 fotos por componente)
    components = payload.get('componentes', {})
    populate_component_sections(doc, components, temp_dir)

    # 4. Listado de repuestos en 4 columnas (D-HPI-029)
    spares = payload.get('repuestos', [])
    populate_spares_table(doc, spares)

    # 5. Maquinados y conclusiones
    populate_recovery_and_conclusions(doc, payload.get('trabajos', []), payload.get('conclusiones', []))

    # 6. Firma indivisible POC-12
    lock_signature(doc)

    # Guardar documento resultante
    doc.save(str(output_path))
    print(f"[HPI-DocGen] Documento Word generado exitosamente: {output_path}")
    return output_path


def main():
    parser = argparse.ArgumentParser(description="Generador Documental Word Oficial HPI")
    parser.add_argument("--template", default="HPI-OP-F004_plantilla_oficial.docx", help="Ruta de plantilla base")
    parser.add_argument("--output", default="informe_generado.docx", help="Ruta de salida .docx")
    parser.add_argument("--payload", default=None, help="Archivo JSON con los datos de la evaluación")

    args = parser.parse_args()

    # Si no se pasó JSON, cargar datos de prueba completos
    if args.payload and Path(args.payload).exists():
        with open(args.payload, 'r', encoding='utf-8') as f:
            data = json.load(f)
    else:
        # Payload de prueba completo
        data = {
            "cliente": "MINERA CHINALCO PERÚ S.A.",
            "ot": "OT-2026-0891",
            "atencion": "Ing. Marco Aurelio Quispe",
            "fecha": "2026-10-14",
            "referencia": "PO-99214-CHIN",
            "guia": "GR-0021-9981",
            "cil": "CIL-0214",
            "descripcion": "Cilindro de Levante Principal",
            "marca": "Komatsu",
            "modelo": "WA600-6",
            "serie": "KM-99214-LEV",
            "parte": "707-01-XZ90",
            "horas": "14500",
            "aplicacion": "Sistema de Levante Frontal",
            "maquinaDescripcion": "Cargador Frontal de Ruedas",
            "maquinaMarca": "Komatsu",
            "maquinaModelo": "WA600",
            "maquinaSerie": "SN-WA-8812",
            "horometro": "15200",
            "repuestos": [
                {"item": 1, "descripcion": "Kit de sellos de alta presión para vástago", "np": "SK-WA600-V", "cantidad": "1"},
                {"item": 2, "descripcion": "Banda guía de pistón en bronce fosforado", "np": "BG-220-P", "cantidad": "2"},
                {"item": 3, "descripcion": "Rascador metálico para vástago", "np": "RS-WA600-M", "cantidad": "1"},
                {"item": 4, "descripcion": "O-ring de sello estático de tapa", "np": "OR-180-V90", "cantidad": "2"}
            ],
            "trabajos": [
                "Cromado duro de vástago de 120 mm a cota nominal y pulido espejo.",
                "Bruñido interior de camisa de cilindro para eliminar rayaduras longitudinales.",
                "Fabricación y maquinado de buje de bronce para ojo de vástago."
            ],
            "conclusiones": [
                "El cilindro presenta desgaste moderado en sellos por contaminación de partículas abrasivas.",
                "La camisa y el vástago se encuentran recuperables mediante los procesos estándar de taller HPI.",
                "Se garantiza prueba hidrostática a 3500 PSI tras el armado completo."
            ]
        }

    generate_hpi_docx(args.template, args.output, data)


if __name__ == '__main__':
    main()
