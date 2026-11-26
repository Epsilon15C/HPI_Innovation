import json
import re
import subprocess
import sys
import unicodedata
import uuid
from pathlib import Path
import openpyxl


def norm_text(v: str) -> str:
    s = unicodedata.normalize("NFD", str(v or ""))
    s = "".join(ch for ch in s if unicodedata.category(ch) != "Mn")
    return re.sub(r"\s+", " ", s).strip().lower()


def clean(v) -> str:
    return re.sub(r"\s+", " ", str(v if v is not None else "")).strip()


def norm_header(v) -> str:
    s = unicodedata.normalize("NFD", str(v if v is not None else ""))
    s = "".join(ch for ch in s if unicodedata.category(ch) != "Mn")
    return re.sub(r"[^a-z0-9]+", " ", s.lower()).strip()


HEADER_ALIASES = {
    "cylinder_pn": (
        "np cilindro",
        "n p cilindro",
        "p n cilindro",
        "pn cilindro",
        "n parte cilindro",
        "parte cilindro",
    ),
    "kit_pn": (
        "np kit sellos",
        "np kit de sellos",
        "np kit sello",
        "np kit de sello",
        "n p kit sellos",
        "n p kit de sellos",
        "p n kit de sello",
        "p n kit de sellos",
        "pn kit de sello",
        "pn kit de sellos",
        "pn kit sellos",
        "kit de sello",
        "kit de sellos",
    ),
    "comp": ("componente", "componentes"),
    "aplicacion": ("aplicacion",),
    "model": ("modelo",),
    "brand": ("marca",),
    "desc": ("descripcion sello", "descripcion", "sello"),
    "pn_item": ("np sello", "n p sello", "np", "n p", "n parte", "n de parte", "p n", "pn", "n parte sello", "pn sello"),
    "dims": ("dimensiones", "medidas"),
    "qty": ("cantidad", "cant"),
}


def resolve_headers(header_row):
    col_map = {}
    for idx, cell in enumerate(header_row):
        norm = norm_header(cell)
        if not norm:
            continue
        for key, aliases in HEADER_ALIASES.items():
            if key not in col_map and norm in aliases:
                col_map[key] = idx
                break
    if "comp" not in col_map:
        raise ValueError(
            'No se encontró la columna requerida "COMPONENTE" en los encabezados del Excel.'
        )
    return col_map


def load_components(xlsx_path: Path):
    wb = openpyxl.load_workbook(xlsx_path, data_only=True, read_only=True)
    ws = wb[wb.sheetnames[0]]
    rows_iter = ws.iter_rows(values_only=True)
    col_map = None
    groups = {}
    for row in rows_iter:
        if not any(x is not None and str(x).strip() for x in row):
            continue
        if col_map is None:
            col_map = resolve_headers(row)
            continue

        def pick(key, default=""):
            idx = col_map.get(key)
            if idx is None or idx >= len(row):
                return default
            return row[idx]

        cylinder_pn = clean(pick("cylinder_pn"))
        kit_pn = clean(pick("kit_pn"))
        comp = clean(pick("comp"))
        aplicacion = clean(pick("aplicacion"))
        model = clean(pick("model"))
        brand = clean(pick("brand"))
        desc = clean(pick("desc"))
        pn_item = clean(pick("pn_item"))
        dims = clean(pick("dims"))
        qty_raw = pick("qty", 1)
        try:
            qty = max(1, min(999, int(round(float(qty_raw)))))
        except Exception:
            qty = 1

        if not comp:
            continue

        data = {
            "descripcion": comp,
            "marca": brand,
            "modelo": model,
            "parte": cylinder_pn,
            "aplicacion": aplicacion,
        }
        sig = "|".join(
            [
                norm_text(data["descripcion"]),
                norm_text(data["marca"]),
                norm_text(data["modelo"]),
                norm_text(data["parte"]),
                norm_text(data["aplicacion"]),
            ]
        )

        if sig not in groups:
            groups[sig] = {
                "signature": sig,
                "data": data,
                "seals": {"kitPn": kit_pn, "items": []},
            }
        elif not groups[sig]["seals"]["kitPn"] and kit_pn:
            groups[sig]["seals"]["kitPn"] = kit_pn

        if desc or pn_item or dims:
            groups[sig]["seals"]["items"].append(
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
        print("Uso: python harness/import-components-excel.py <ruta_excel.xlsx>", file=sys.stderr)
        sys.exit(1)
    xlsx = Path(sys.argv[1])
    entries = load_components(xlsx)
    sql_lines = ["BEGIN;"]
    for e in entries:
        def q(s: str) -> str:
            return "'" + s.replace("'", "''") + "'"
        data_json = json.dumps(e["data"], ensure_ascii=False)
        seals_json = json.dumps(e["seals"], ensure_ascii=False)
        sql_lines.append(
            f"""INSERT INTO local_hpi.component_catalog(id, revision, signature, data, seals)
VALUES ({q(str(uuid.uuid4()))}, 1, {q(e['signature'])}, {q(data_json)}::jsonb, {q(seals_json)}::jsonb)
ON CONFLICT (signature) DO UPDATE SET
  data = EXCLUDED.data,
  seals = EXCLUDED.seals,
  revision = local_hpi.component_catalog.revision + 1,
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
    total_seals = sum(len(e["seals"]["items"]) for e in entries)
    print(f"IMPORTED_OK: components={len(entries)} seal_items={total_seals}")


if __name__ == "__main__":
    main()
