/**
 * Normaliza el código CIL según la regla aprobada (D-HPI-CIL):
 * - Quita espacios en blanco de los extremos (trim).
 * - Comparación insensible a mayúsculas/minúsculas (uppercase).
 * - PRESERVA guiones, ceros a la izquierda y espacios internos.
 * Ejemplo: "  cil-0024  " -> "CIL-0024", "cil 02" -> "CIL 02".
 */
export function normalizeCil(cil?: string): string {
  if (!cil) return '';
  return cil.trim().toUpperCase();
}

/**
 * Normaliza la Orden de Trabajo (OT):
 * - Extrae el número correlativo continuo (ej. '2045', 'OT-2045', 'OT 2045' -> '2045').
 * - Preserva mayúsculas y quita espacios en blanco.
 */
export function normalizeOt(ot?: string): string {
  if (!ot) return '';
  const trimmed = ot.trim().toUpperCase();
  const stripped = trimmed.replace(/^OT\s*[-_]?\s*/i, '');
  return stripped || trimmed;
}

/**
 * Calcula el siguiente correlativo CIL (CIL-01, CIL-02, etc.) en base a los CIL existentes.
 */
export function calculateNextCil(existingCilList: string[]): string {
  const usedNums = new Set<number>();
  for (const cil of existingCilList) {
    const match = (cil || '').match(/(\d+)/);
    if (match) {
      usedNums.add(parseInt(match[1], 10));
    }
  }

  let next = 1;
  while (usedNums.has(next)) {
    next++;
  }

  return `CIL-${String(next).padStart(2, '0')}`;
}
