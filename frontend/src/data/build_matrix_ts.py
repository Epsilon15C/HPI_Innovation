import csv
import io
import json
from pathlib import Path

BASE = Path(__file__).parent
raw_file = BASE / "raw_matrix.txt"
output_file = BASE / "hpiMasterMatrix.ts"

content = raw_file.read_text(encoding="utf-8")

sections = content.split("---SEPARADOR_")
sec0 = sections[0].strip() # Hallazgos
sec1 = sections[1].replace("ZONAS---\n", "").strip() # Zonas
sec2 = sections[2].replace("REGLAS---\n", "").strip() # Reglas
sec3 = sections[3].replace("RECOMENDACIONES---\n", "").strip() # Recomendaciones

def parse_csv_section(text):
    reader = csv.DictReader(io.StringIO(text))
    return list(reader)

hallazgos = parse_csv_section(sec0)
zonas = parse_csv_section(sec1)
reglas = parse_csv_section(sec2)
recoms = parse_csv_section(sec3)

print(f"Hallazgos: {len(hallazgos)}")
print(f"Zonas: {len(zonas)}")
print(f"Reglas: {len(reglas)}")
print(f"Recomendaciones: {len(recoms)}")

h_data = [
    {
        "id": h["ID_HALLAZGO"],
        "familia": h["FAMILIA"],
        "componente": h["COMPONENTE_APLICABLE"],
        "zonaSugerida": h["ZONA_SUGERIDA"],
        "hallazgo": h["HALLAZGO_NORMALIZADO"],
        "aplicaSeveridad": h["SEVERIDAD_APLICA"].strip().lower() == 'sí',
        "requiereMedicion": h["MEDICION_RECOMENDADA"].strip().lower() == 'sí',
        "redaccionBase": h["REDACCION_BASE"],
        "estado": h["ESTADO_CATALOGO"]
    }
    for h in hallazgos
]

z_data = [
    {
        "componente": z["COMPONENTE"],
        "idZona": z["ID_ZONA"],
        "zona": z["ZONA_NORMALIZADA"],
        "requiereMedicion": z["REQUIERE_MEDICION"]
    }
    for z in zonas
]

rec_data = [
    {
        "id": r["ID_RECOMENDACION"],
        "recomendacion": r["RECOMENDACION_NORMALIZADA"],
        "familia": r["FAMILIA_RECOMENDACION"],
        "objeto": r["OBJETO"],
        "criterio": r["CRITERIO_DE_APLICACION"]
    }
    for r in recoms
]

reg_data = [
    {
        "idRegla": rg["ID_REGLA"],
        "idHallazgo": rg["ID_HALLAZGO"],
        "contexto": rg.get("CONTEXTO / CONDICION", ""),
        "idRecomendacion": rg["ID_RECOMENDACION"],
        "prioridad": rg["PRIORIDAD_SUGERIDA"],
        "condicion": rg["CONDICION_DE_ACTIVACION"]
    }
    for rg in reglas
]

ts_code = f"""// ============================================================================
// MATRIZ MAESTRA HPI v4 — CATÁLOGO DE HALLAZGOS, ZONAS Y RECOMENDACIONES
// Generado automáticamente a partir de la especificación técnica oficial
// ============================================================================

export interface HallazgoCatalogo {{
  id: string;
  familia: string;
  componente: string;
  zonaSugerida: string;
  hallazgo: string;
  aplicaSeveridad: boolean;
  requiereMedicion: boolean;
  redaccionBase: string;
  estado: string;
}}

export interface ZonaCatalogo {{
  componente: string;
  idZona: string;
  zona: string;
  requiereMedicion: string;
}}

export interface RecomendacionCatalogo {{
  id: string;
  recomendacion: string;
  familia: string;
  objeto: string;
  criterio: string;
}}

export interface ReglaHallazgoRecomendacion {{
  idRegla: string;
  idHallazgo: string;
  contexto: string;
  idRecomendacion: string;
  prioridad: string;
  condicion: string;
}}

export const CATALOGO_HALLAZGOS: HallazgoCatalogo[] = {json.dumps(h_data, indent=2, ensure_ascii=False)};

export const ZONAS_POR_COMPONENTE: ZonaCatalogo[] = {json.dumps(z_data, indent=2, ensure_ascii=False)};

export const CATALOGO_RECOMENDACIONES: RecomendacionCatalogo[] = {json.dumps(rec_data, indent=2, ensure_ascii=False)};

export const REGLAS_MATRIZ: ReglaHallazgoRecomendacion[] = {json.dumps(reg_data, indent=2, ensure_ascii=False)};
"""

output_file.write_text(ts_code, encoding="utf-8")
print(f"Generado exitosamente: {output_file}")
