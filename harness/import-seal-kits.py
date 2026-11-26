import json
import re
import subprocess
import sys
import unicodedata
from pathlib import Path
import openpyxl


def norm_pn(v: str) -> str:
    s = unicodedata.normalize("NFD", str(v or ""))
    s = "".join(ch for ch in s if unicodedata.category(ch) != "Mn")
    return re.sub(r"[^A-Z0-9]", "", s.upper())


def norm_text(v: str) -> str:
    s = unicodedata.normalize("NFD", str(v or ""))
    s = "".join(ch for ch in s if unicodedata.category(ch) != "Mn")
    return re.sub(r"\s+", " ", s.upper()).strip()


def clean(v) -> str:
    return re.sub(r"\s+", " ", str(v if v is not None else "")).strip()


def load_kits(xlsx_path: Path):
    wb = openpyxl.load_workbook(xlsx_path, data_only=True, read_only=True)
    ws = wb[wb.sheetnames[0]]
    groups = {}
    for row in ws.iter_rows(min_row=2, values_only=True):
        if not any(x is not None for x in row):
            continue
        cylinder_pn = clean(row[0] if len(row) > 0 else "")
        kit_pn = clean(row[1] if len(row) > 1 else "")
        comp = clean(row[2] if len(row) > 2 else "")
        model = clean(row[3] if len(row) > 3 else "")
        brand = clean(row[4] if len(row) > 4 else "")
        desc = clean(row[5] if len(row) > 5 else "")
        pn_item = clean(row[6] if len(row) > 6 else "")
        dims = clean(row[7] if len(row) > 7 else "")
        qty_raw = row[8] if len(row) > 8 else 1
        try:
            qty = max(1, min(999, int(round(float(qty_raw)))))
        except Exception:
            qty = 1

        if not (cylinder_pn or kit_pn or comp or model or brand):
            continue

        pn_n = norm_pn(cylinder_pn)
        kit_n = norm_pn(kit_pn)
        if pn_n:
            sig = f"pn:{pn_n}"
        elif kit_n:
            sig = f"kit:{kit_n}|{norm_text(model)}|{norm_text(comp)}"
        else:
            sig = f"desc:{norm_text(comp)}|{norm_text(model)}|{norm_text(brand)}"

        if sig not in groups:
            groups[sig] = {
                "signature": sig,
                "cylinder_pn": cylinder_pn,
                "cylinder_pn_norm": pn_n,
                "kit_pn": kit_pn,
                "kit_pn_norm": kit_n,
                "component_name": comp,
                "model": model,
                "brand": brand,
                "items": [],
            }
        else:
            g = groups[sig]
            if not g["kit_pn"] and kit_pn:
                g["kit_pn"] = kit_pn
                g["kit_pn_norm"] = kit_n
            if not g["component_name"] and comp:
                g["component_name"] = comp
            if not g["model"] and model:
                g["model"] = model
            if not g["brand"] and brand:
                g["brand"] = brand

        if desc or pn_item or dims:
            groups[sig]["items"].append(
                {
                    "descripcion": desc or "SELLO",
                    "partNumber": pn_item,
                    "dimensions": dims,
                    "quantity": qty,
                }
            )
    return list(groups.values())


def main():
    if len(sys.argv) < 2:
        print("Uso: python harness/import-seal-kits.py <ruta_excel.xlsx>", file=sys.stderr)
        sys.exit(1)
    xlsx = Path(sys.argv[1])
    kits = load_kits(xlsx)
    sql_lines = ["BEGIN;"]
    for k in kits:
        def q(s: str) -> str:
            return "'" + s.replace("'", "''") + "'"
        items_json = json.dumps(k["items"], ensure_ascii=False)
        sql_lines.append(
            f"""INSERT INTO local_hpi.seal_kits(
  signature, cylinder_pn, cylinder_pn_norm, kit_pn, kit_pn_norm,
  component_name, model, brand, items
) VALUES (
  {q(k['signature'])}, {q(k['cylinder_pn'])}, {q(k['cylinder_pn_norm'])},
  {q(k['kit_pn'])}, {q(k['kit_pn_norm'])},
  {q(k['component_name'])}, {q(k['model'])}, {q(k['brand'])},
  {q(items_json)}::jsonb
) ON CONFLICT (signature) DO UPDATE SET
  cylinder_pn = EXCLUDED.cylinder_pn,
  cylinder_pn_norm = EXCLUDED.cylinder_pn_norm,
  kit_pn = EXCLUDED.kit_pn,
  kit_pn_norm = EXCLUDED.kit_pn_norm,
  component_name = EXCLUDED.component_name,
  model = EXCLUDED.model,
  brand = EXCLUDED.brand,
  items = EXCLUDED.items,
  revision = local_hpi.seal_kits.revision + 1,
  updated_at = now();"""
        )
    sql_lines.append("COMMIT;")
    sql = "\n".join(sql_lines)
    proc = subprocess.run(
        ["docker", "compose", "exec", "-T", "db", "psql", "-v", "ON_ERROR_STOP=1", "-U", "hpi_local", "-d", "hpi_local"],
        input=sql.encode("utf-8"),
        capture_output=True,
    )
    if proc.returncode != 0:
        print(proc.stderr.decode("utf-8", errors="replace"), file=sys.stderr)
        sys.exit(proc.returncode)
    total_items = sum(len(k["items"]) for k in kits)
    print(f"IMPORTED_OK: kits={len(kits)} seal_items={total_items}")


if __name__ == "__main__":
    main()
