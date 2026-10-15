import docx

doc = docx.Document('HPI-OP-F004_plantilla_oficial.docx')
print(f'Total párrafos: {len(doc.paragraphs)}')
print(f'Total tablas: {len(doc.tables)}')

for i, t in enumerate(doc.tables):
    first_cell = t.cell(0, 0).text.strip().replace('\n', ' ') if len(t.rows) and len(t.columns) else ''
    last_cell = t.cell(len(t.rows)-1, 0).text.strip().replace('\n', ' ') if len(t.rows) and len(t.columns) else ''
    print(f'Tabla [{i}]: {len(t.rows)} filas x {len(t.columns)} cols | Celda (0,0): "{first_cell[:45]}" | Última fila: "{last_cell[:40]}"')
