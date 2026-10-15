import docx

doc = docx.Document('HPI-OP-F004_plantilla_oficial.docx')

def print_table_structure(tbl_idx):
    t = doc.tables[tbl_idx]
    print(f"\n--- TABLA [{tbl_idx}] ({len(t.rows)} filas x {len(t.columns)} cols) ---")
    for r_idx, row in enumerate(t.rows):
        cells_text = [f"C{c_idx}: '{cell.text.strip().replace(chr(10), ' ')}'" for c_idx, cell in enumerate(row.cells)]
        print(f"  Fila {r_idx}: {' | '.join(cells_text)}")

# Inspeccionar cabeceras generales (0, 1, 2)
for idx in [0, 1, 2, 3, 4, 12, 13, 14]:
    print_table_structure(idx)
