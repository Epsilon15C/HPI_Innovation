import { ComponenteDimensional, PlantillaDimensional, Evaluation } from '../types/hpi';

export interface CampoDimensionalDef {
  key: string;
  label: string;
  placeholder?: string;
  unit?: string;
  gridSpan?: number;
}

export interface GrupoDimensionalDef {
  titulo: string;
  campos: CampoDimensionalDef[];
}

export interface PlantillaDimensionalConfig {
  tipo: PlantillaDimensional;
  label: string;
  defaultNombre: string;
  diagramaUrl: string;
  grupos: GrupoDimensionalDef[];
}

export const PLANTILLAS_CONFIG: Record<PlantillaDimensional, PlantillaDimensionalConfig> = {
  camisa: {
    tipo: 'camisa',
    label: 'Camisa / Tubo Cilindro',
    defaultNombre: 'Camisa',
    diagramaUrl: '/diagramas/camisa.png',
    grupos: [
      {
        titulo: 'Diámetros Interiores y Exteriores',
        campos: [
          { key: 'A1', label: 'Ø Interior A1', placeholder: '0.00' },
          { key: 'A2', label: 'Ø Interior A2', placeholder: '0.00' },
          { key: 'A3', label: 'Ø Interior A3', placeholder: '0.00' },
          { key: 'A4', label: 'Ø Interior A4', placeholder: '0.00' },
          { key: 'C', label: 'Ø Exterior C', placeholder: '0.00' },
          { key: 'diametro_sellado', label: 'Diámetro de sellado B', placeholder: '0.00' },
        ],
      },
      {
        titulo: 'Longitudes y Medidas de Carrera',
        campos: [
          { key: 'D', label: 'Long. de bruñido (D)', placeholder: '0.00' },
          { key: 'E', label: 'Long. Total (E)', placeholder: '0.00' },
        ],
      },
      {
        titulo: 'Cáncamo / Horquilla Posterior',
        campos: [
          { key: 'F', label: 'Ø Interior ojo u horquilla (F)', placeholder: '0.00' },
          { key: 'G', label: 'Ø Interior cojinete o rótula (G)', placeholder: '0.00' },
          { key: 'H', label: 'Ancho ojo u horquilla (H)', placeholder: '0.00' },
        ],
      },
      {
        titulo: 'Deformación Mecánica',
        campos: [
          { key: 'flexion_1', label: 'Flexión 1', placeholder: '0.00' },
          { key: 'flexion_2', label: 'Flexión 2', placeholder: '0.00' },
          { key: 'flexion_3', label: 'Flexión 3', placeholder: '0.00' },
        ],
      },
    ],
  },
  vastago: {
    tipo: 'vastago',
    label: 'Vástago Cromado',
    defaultNombre: 'Vástago',
    diagramaUrl: '/diagramas/vastago.png',
    grupos: [
      {
        titulo: 'Diámetros de Barra y Espiga',
        campos: [
          { key: 'A1', label: 'Ø de vástago A1', placeholder: '0.00' },
          { key: 'A2', label: 'Ø de vástago A2', placeholder: '0.00' },
          { key: 'A3', label: 'Ø de vástago A3', placeholder: '0.00' },
          { key: 'A4', label: 'Ø de vástago A4', placeholder: '0.00' },
          { key: 'C', label: 'Ø Espiga C', placeholder: '0.00' },
        ],
      },
      {
        titulo: 'Longitudes de Barra',
        campos: [
          { key: 'D', label: 'Long. de cromado (D)', placeholder: '0.00' },
          { key: 'E', label: 'Long. Total (E)', placeholder: '0.00' },
        ],
      },
      {
        titulo: 'Cáncamo / Horquilla',
        campos: [
          { key: 'F', label: 'Ø Interior ojo u horquilla (F)', placeholder: '0.00' },
          { key: 'G', label: 'Ø Interior cojinete o rótula (G)', placeholder: '0.00' },
          { key: 'H', label: 'Ancho ojo u horquilla (H)', placeholder: '0.00' },
        ],
      },
      {
        titulo: 'Control de Calidad, Cromo y Flexión',
        campos: [
          { key: 'flexion_1', label: 'Flexión 1', placeholder: '0.00' },
          { key: 'flexion_2', label: 'Flexión 2', placeholder: '0.00' },
          { key: 'flexion_3', label: 'Flexión 3', placeholder: '0.00' },
          { key: 'diametro_sellado', label: 'Diámetro de sellado', placeholder: '0.00' },
          { key: 'espesor_cr', label: 'Espesor de Cr', placeholder: '0.00' },
          { key: 'dureza', label: 'Dureza', placeholder: 'Ej: 60 HRC' },
        ],
      },
    ],
  },
  cuerpo_intermedio: {
    tipo: 'cuerpo_intermedio',
    label: 'Cuerpo Intermedio (Telescópico)',
    defaultNombre: 'Cuerpo intermedio 1',
    diagramaUrl: '/diagramas/cuerpo_intermedio.png',
    grupos: [
      {
        titulo: 'Longitudes y Apoyos de Sello',
        campos: [
          { key: 'C', label: 'Longitud cromada (C)', placeholder: '0.00' },
          { key: 'D', label: 'Longitud bruñida (D)', placeholder: '0.00' },
          { key: 'pestana_apoyo', label: 'Pestaña de apoyo sello principal', placeholder: '0.00' },
          { key: 'diametro_sellado_tapa', label: 'Ø sellado para tapa', placeholder: '0.00' },
          { key: 'E', label: 'Long. Total (E)', placeholder: '0.00' },
        ],
      },
      {
        titulo: 'Diámetros Exteriores e Interiores',
        campos: [
          { key: 'A', label: 'Ø Ext. cromado A', placeholder: '0.00' },
          { key: 'B', label: 'Ø Int. bruñido B', placeholder: '0.00' },
        ],
      },
      {
        titulo: 'Control de Calidad, Cromo y Flexión',
        campos: [
          { key: 'flexion_1', label: 'Flexión 1', placeholder: '0.00' },
          { key: 'flexion_2', label: 'Flexión 2', placeholder: '0.00' },
          { key: 'flexion_3', label: 'Flexión 3', placeholder: '0.00' },
          { key: 'diametro_sellado', label: 'Diámetro de sellado', placeholder: '0.00' },
          { key: 'espesor_cr', label: 'Espesor de Cr', placeholder: '0.00' },
          { key: 'dureza', label: 'Dureza', placeholder: 'Ej: 60 HRC' },
        ],
      },
    ],
  },
  tapa: {
    tipo: 'tapa',
    label: 'Tapa (Principal / Roscada)',
    defaultNombre: 'Tapa principal',
    diagramaUrl: '/diagramas/tapa.png',
    grupos: [
      {
        titulo: 'Diámetros',
        campos: [
          { key: 'A', label: 'Ø exterior (A)', placeholder: '0.00' },
          { key: 'B', label: 'Ø apoyo sello principal (B)', placeholder: '0.00' },
          { key: 'C', label: 'Ø de sellado (C)', placeholder: '0.00' },
        ],
      },
      {
        titulo: 'Otras medidas',
        campos: [
          { key: 'D', label: 'Long. total (D)', placeholder: '0.00' },
          {
            key: 'luz_sellados',
            label: 'Luz entre sellados de tapa/Cilindro',
            placeholder: '0.00',
          },
        ],
      },
    ],
  },
  piston: {
    tipo: 'piston',
    label: 'Pistón',
    defaultNombre: 'Pistón',
    diagramaUrl: '/diagramas/piston.png',
    grupos: [
      {
        titulo: 'Diámetros',
        campos: [
          { key: 'A', label: 'Ø exterior (A)', placeholder: '0.00' },
          { key: 'B', label: 'Ø Interior (B)', placeholder: '0.00' },
          { key: 'C', label: 'Ø de sellado (C)', placeholder: '0.00' },
        ],
      },
      {
        titulo: 'Otras medidas',
        campos: [
          { key: 'D', label: 'Long. total (D)', placeholder: '0.00' },
          {
            key: 'luz_sellados',
            label: 'Luz entre sellados de pistón/Vástago',
            placeholder: '0.00',
          },
        ],
      },
    ],
  },
};

/**
 * Crea un nuevo componente dimensional con ID único
 */
export function crearComponenteDimensional(
  plantilla: PlantillaDimensional,
  customNombre?: string,
): ComponenteDimensional {
  const conf = PLANTILLAS_CONFIG[plantilla];
  const uniqueId = 'dim-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6);
  return {
    id: uniqueId,
    nombre: customNombre || conf.defaultNombre,
    plantilla,
    medidas: {},
  };
}

/**
 * Detecta la plantilla dimensional correspondiente a un nombre o tipo de pieza
 */
export function inferirPlantillaDimensional(tipoOTexto: string): PlantillaDimensional {
  const lower = (tipoOTexto || '').toLowerCase();
  if (lower.includes('intermedio')) return 'cuerpo_intermedio';
  if (lower.includes('camisa') || lower.includes('cilindro') || lower.includes('tubo'))
    return 'camisa';
  if (lower.includes('vástago') || lower.includes('vastago') || lower.includes('barra'))
    return 'vastago';
  if (lower.includes('tapa')) return 'tapa';
  if (
    lower.includes('pistón') ||
    lower.includes('piston') ||
    lower.includes('émbolo') ||
    lower.includes('embolo')
  )
    return 'piston';
  return 'camisa';
}

/**
 * Inicializa o sincroniza la lista de componentes dimensionales a partir de la evaluación
 */
export function inicializarComponentesDimensionales(
  evaluacion: Evaluation,
): ComponenteDimensional[] {
  // 1. Si ya cuenta con componentes dimensionales guardados, respetarlos
  if (evaluacion.componentesDimensionales && evaluacion.componentesDimensionales.length > 0) {
    return evaluacion.componentesDimensionales;
  }

  // 2. Si no, sintetizarlos a partir de componentesEvaluados
  const comps = evaluacion.componentesEvaluados || [];
  if (comps.length > 0) {
    const generados: ComponenteDimensional[] = [];
    comps.forEach((c, idx) => {
      const plantilla = inferirPlantillaDimensional(c.tipo);
      // Evitar piezas accesorias que no usan planos de metrología pesada (sellos, pernos, etc.)
      const lower = c.tipo.toLowerCase();
      if (
        lower.includes('sello') ||
        lower.includes('perno') ||
        lower.includes('empaquetadura') ||
        lower.includes('accesorio')
      ) {
        return;
      }

      const nombre = c.posicion ? `${c.tipo} (${c.posicion})` : c.tipo;
      // Traer medidas legacy si existen
      const legacyMedidas =
        evaluacion.dimensiones?.[c.tipo] || evaluacion.dimensiones?.[nombre] || {};

      generados.push({
        id: `dim-comp-${idx}-${c.id}`,
        nombre,
        plantilla,
        medidas: { ...legacyMedidas },
      });
    });

    if (generados.length > 0) {
      return generados;
    }
  }

  // 3. Fallback estándar oficial (4 piezas canónicas)
  const legacyCamisa = evaluacion.dimensiones?.['Camisa'] || {};
  const legacyVastago = evaluacion.dimensiones?.['Vástago'] || {};
  const legacyTapa = evaluacion.dimensiones?.['Tapa principal'] || {};
  const legacyPiston = evaluacion.dimensiones?.['Pistón'] || {};

  return [
    {
      id: 'dim-std-camisa',
      nombre: 'Camisa',
      plantilla: 'camisa',
      medidas: { ...legacyCamisa },
    },
    {
      id: 'dim-std-vastago',
      nombre: 'Vástago',
      plantilla: 'vastago',
      medidas: { ...legacyVastago },
    },
    {
      id: 'dim-std-tapa',
      nombre: 'Tapa principal',
      plantilla: 'tapa',
      medidas: { ...legacyTapa },
    },
    {
      id: 'dim-std-piston',
      nombre: 'Pistón',
      plantilla: 'piston',
      medidas: { ...legacyPiston },
    },
  ];
}

/**
 * Sincroniza el mapa legacy de dimensiones (Record<string, Record<string, string>>)
 * a partir de la lista de componentes dimensionales para retrocompatibilidad total.
 */
export function syncLegacyDimensionesMap(
  componentesDim: ComponenteDimensional[],
): Record<string, Record<string, string>> {
  const map: Record<string, Record<string, string>> = {};
  componentesDim.forEach((c) => {
    map[c.nombre] = { ...(c.medidas || {}) };
  });
  return map;
}
