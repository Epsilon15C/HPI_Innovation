import { 
  CATALOGO_HALLAZGOS, 
  ZONAS_POR_COMPONENTE, 
  CATALOGO_RECOMENDACIONES, 
  REGLAS_MATRIZ,
  HallazgoCatalogo,
  ZonaCatalogo,
  RecomendacionCatalogo,
  ReglaHallazgoRecomendacion
} from '../data/hpiMasterMatrix';


export interface HallazgoSeleccionado {
  idHallazgo: string;
  zona: string;
  severidad: 'leve' | 'moderada' | 'severa' | 'crítica';
  extension: string;
  medicion?: string;
  redaccionGenerada: string;
  recomendacionesSeleccionadas: string[]; // IDs de RecomendacionCatalogo
}

// Opciones de severidad y extensión para el técnico
export const OPCIONES_SEVERIDAD = [
  { value: 'leve', label: 'Leve / superficial' },
  { value: 'moderada', label: 'Moderada' },
  { value: 'severa', label: 'Severa / profunda' },
  { value: 'crítica', label: 'Crítica / fuera de tolerancia' }
];

export const OPCIONES_EXTENSION = [
  { value: 'zona aislada', label: 'Zona aislada' },
  { value: 'el 25% del área', label: 'Aprox. 25% del área' },
  { value: 'el 50% del área', label: 'Aprox. 50% del área' },
  { value: 'toda la superficie', label: 'Toda la superficie' },
  { value: 'zona de carrera de trabajo', label: 'Zona de carrera de trabajo' },
  { value: 'zona de sellado', label: 'Zona de sellado' },
  { value: 'ambas caras', label: 'Ambas caras' },
  { value: 'ambos extremos', label: 'Ambos extremos' }
];

/**
 * Mapeo inteligente del tipo de componente a las palabras clave del catálogo oficial
 */
export function getComponentFilterKeys(tipo: string): string[] {
  const t = (tipo || '').toLowerCase();

  if (t.includes('cilindro') || t.includes('camisa')) {
    return ['Cilindro / camisa', 'Camisa', 'Bocina', 'Cuerpo intermedio', 'Rótula', 'Cáncamo', 'Componente evaluado'];
  }
  if (t.includes('cuerpo intermedio')) {
    return ['Cuerpo intermedio', 'Cilindro / camisa', 'Bocina', 'Rótula', 'Componente evaluado'];
  }
  if (t.includes('vástago')) {
    return ['Vástago', 'Cáncamo', 'Rótula', 'Bocina', 'Rosca', 'Componente evaluado'];
  }
  if (t.includes('tapa')) {
    return ['Tapa', 'Tapa / block de tomas', 'Tapa / pistón', 'Tapa / componente evaluado', 'Componente evaluado'];
  }
  if (t.includes('pistón') || t.includes('émbolo')) {
    return ['Pistón', 'Pistón / tapa', 'Componente evaluado'];
  }
  if (t.includes('cáncamo') || t.includes('horquilla')) {
    return ['Cáncamo', 'Cáncamo / alojamiento', 'Cáncamo / ojo / horquilla', 'Rótula', 'Bocina', 'Componente evaluado'];
  }
  if (t.includes('rótula')) {
    return ['Rótula', 'Rótula / alojamiento', 'Alojamiento', 'Componente evaluado'];
  }
  if (t.includes('bocina')) {
    return ['Bocina', 'Alojamiento', 'Componente evaluado'];
  }
  if (t.includes('sello') || t.includes('repuesto') || t.includes('limpiador') || t.includes('o-ring')) {
    return ['Sellos y repuestos', 'Kit de sellos', 'Limpiador', 'Anillo porta sello', 'Perno', 'Tapón', 'Accesorios', 'Componente evaluado'];
  }
  if (t.includes('toma') || t.includes('block') || t.includes('cañería')) {
    return ['Toma / block de tomas', 'Cañería', 'Soporte de cañería', 'Tapón', 'Accesorios', 'Componente evaluado'];
  }

  // Fallback genérico: el mismo nombre + Componente evaluado
  return [tipo, 'Componente evaluado'];
}

/**
 * Obtiene las zonas sugeridas en el catálogo para un componente específico
 */
export function getZonasParaComponente(tipo: string): ZonaCatalogo[] {
  const keys = getComponentFilterKeys(tipo);
  const matches = ZONAS_POR_COMPONENTE.filter(z => 
    keys.some(k => z.componente.toLowerCase().includes(k.toLowerCase()))
  );
  if (matches.length > 0) return matches;
  return ZONAS_POR_COMPONENTE.slice(0, 8); // Fallback razonable
}

/**
 * Obtiene los hallazgos catalogados aplicables a un componente
 */
export function getHallazgosParaComponente(tipo: string): HallazgoCatalogo[] {
  const keys = getComponentFilterKeys(tipo);
  const matches = CATALOGO_HALLAZGOS.filter(h => 
    keys.some(k => h.componente.toLowerCase().includes(k.toLowerCase())) ||
    h.componente === 'Componente evaluado'
  );
  if (matches.length > 0) return matches;
  return CATALOGO_HALLAZGOS.slice(0, 10);
}

/**
 * Genera la redacción técnica estandarizada reemplazando las variables en redaccionBase
 */
export function redactarComentario(
  hallazgo: HallazgoCatalogo,
  zona: string,
  severidad: string,
  extension: string,
  medicion?: string
): string {
  let texto = hallazgo.redaccionBase || '';

  // Ajustes gramaticales según severidad
  let sevStr = severidad;
  if (severidad === 'leve') sevStr = 'leves';
  if (severidad === 'moderada') sevStr = 'moderadas';
  if (severidad === 'severa') sevStr = 'severas';
  if (severidad === 'crítica') sevStr = 'críticas';

  texto = texto
    .replace('{severidad}', sevStr)
    .replace('{extension}', extension || 'zona de trabajo')
    .replace('{zona}', zona || hallazgo.zonaSugerida);

  // Si la plantilla no tenía variables explícitas, asegurar coherencia
  if (!hallazgo.redaccionBase.includes('{severidad}') && severidad) {
    texto = `${zona ? `En ${zona}: ` : ''}${texto} (Severidad: ${severidad}, Extensión: ${extension}).`;
  }

  if (medicion && medicion.trim()) {
    texto += ` Medición registrada: ${medicion.trim()}.`;
  }

  return texto;
}

/**
 * Obtiene las recomendaciones sugeridas por las reglas de la matriz para un hallazgo
 */
export interface RecomendacionSugerida {
  regla: ReglaHallazgoRecomendacion;
  recomendacion: RecomendacionCatalogo;
  esPrincipal: boolean;
}

export function getRecomendacionesParaHallazgo(idHallazgo: string): RecomendacionSugerida[] {
  const reglas = REGLAS_MATRIZ.filter(r => r.idHallazgo === idHallazgo);
  const resultado: RecomendacionSugerida[] = [];

  for (const reg of reglas) {
    const rec = CATALOGO_RECOMENDACIONES.find(r => r.id === reg.idRecomendacion);
    if (rec) {
      resultado.push({
        regla: reg,
        recomendacion: rec,
        esPrincipal: reg.prioridad?.toLowerCase().includes('principal') || false
      });
    }
  }

  return resultado;
}

/**
 * Clasifica si una recomendación corresponde a "Repuesto"
 */
export function esRecomendacionRepuesto(rec: RecomendacionCatalogo): boolean {
  const fam = rec.familia.toLowerCase();
  const txt = rec.recomendacion.toLowerCase();
  return (
    fam.includes('reemplazo') ||
    fam.includes('sellado') ||
    fam.includes('fabricación') ||
    fam.includes('fijación') ||
    txt.includes('reemplazar') ||
    txt.includes('cambiar') ||
    txt.includes('fabricar') ||
    txt.includes('kit de sellos') ||
    txt.includes('bocina') ||
    txt.includes('rótula') ||
    txt.includes('perno')
  );
}

/**
 * Clasifica si una recomendación corresponde a "Maquinado / Recuperación"
 */
export function esRecomendacionMaquinado(rec: RecomendacionCatalogo): boolean {
  const fam = rec.familia.toLowerCase();
  const txt = rec.recomendacion.toLowerCase();
  return (
    fam.includes('mecanizado') ||
    fam.includes('recuperación') ||
    fam.includes('acabado') ||
    fam.includes('bruñido') ||
    fam.includes('cromado') ||
    txt.includes('bruñido') ||
    txt.includes('cromado') ||
    txt.includes('rectificado') ||
    txt.includes('pulido') ||
    txt.includes('recuperar') ||
    txt.includes('barrenar') ||
    txt.includes('rellenar')
  );
}

/**
 * Estima una cantidad o unidad estándar para un repuesto sugerido
 */
export function inferirCantidadRepuesto(rec: RecomendacionCatalogo): string {
  const t = rec.recomendacion.toLowerCase();
  if (t.includes('kit de sellos') || t.includes('sellos')) return '1 jgo';
  if (t.includes('pernos') || t.includes('tornillería')) return '1 cto';
  if (t.includes('bocina')) return '2 und';
  return '1 und';
}

export {consolidarInformeDesdeRecomendaciones} from '../../../shared/report-consolidation';
