/**
 * Catálogo Maestro de Partes y Recomendaciones Técnicas HPI bajo estándar ASD-STE100.
 * Reglas:
 * 1. Verbos en infinitivo aprobados.
 * 2. Oraciones de máximo 15 palabras sin muletillas ni redundancias ("proceder a", "se recomienda", "nuevo de reemplazo", etc.).
 * 3. Desacoplado de la observación física (la observación es pericial manual; la recomendación es la acción de taller).
 */

export type TechnicalAction = 'reutilizar' | 'reparar' | 'reemplazar';

export interface ComponentPartDefinition {
  id: string;
  name: string;
  actions: Record<TechnicalAction, string[]>;
}

export interface ComponentDefinitionSTE100 {
  tipo: string;
  aliases?: string[];
  partes: ComponentPartDefinition[];
}

export const APPROVED_STE100_VERBS = [
  'Limpiar',
  'Bruñir',
  'Pulir',
  'Cromar',
  'Rectificar',
  'Rellenar',
  'Barrenar',
  'Maquinar',
  'Repasar',
  'Fabricar',
  'Reemplazar',
  'Mantener',
  'Reparar',
  'Acondicionar',
  'Solicitar'
] as const;

export const FORBIDDEN_STE100_PHRASES = [
  'proceder a',
  'se recomienda',
  'efectuar el trabajo',
  'del mismo',
  'de la misma',
  'nuevo de reemplazo',
  'se sugiere',
  'es necesario'
] as const;

export const CATALOGO_STE100: ComponentDefinitionSTE100[] = [
  {
    tipo: 'Cilindro / camisa',
    aliases: ['Cilindro', 'camisa', 'Camisa'],
    partes: [
      {
        id: 'tubo_interior',
        name: 'Tubo interior',
        actions: {
          reutilizar: [
            'Mantener tubo interior en servicio. Limpiar diámetro interior.'
          ],
          reparar: [
            'Bruñir diámetro interior hasta eliminar imperfecciones.',
            'Pulir superficie interior localizada.'
          ],
          reemplazar: [
            'Reemplazar tubo por tubo microbruñido.',
            'Fabricar cilindro completo nuevo.'
          ]
        }
      },
      {
        id: 'cancamo_posterior',
        name: 'Cáncamo posterior',
        actions: {
          reutilizar: [
            'Mantener cáncamo posterior en servicio.'
          ],
          reparar: [
            'Rellenar y barrenar alojamiento de cáncamo posterior.',
            'Rellenar y maquinar caras de cáncamo posterior.'
          ],
          reemplazar: [
            'Fabricar cáncamo posterior nuevo.'
          ]
        }
      },
      {
        id: 'tomas_hidraulicas',
        name: 'Tomas hidráulicas',
        actions: {
          reutilizar: [
            'Mantener tomas hidráulicas en servicio.'
          ],
          reparar: [
            'Rectificar cara de asiento de tomas hidráulicas.',
            'Repasar roscas de tomas hidráulicas.'
          ],
          reemplazar: [
            'Fabricar e instalar tomas hidráulicas nuevas.'
          ]
        }
      },
      {
        id: 'superficie_exterior',
        name: 'Superficie exterior y cañerías',
        actions: {
          reutilizar: [
            'Mantener superficie exterior en servicio. Limpiar externamente.'
          ],
          reparar: [
            'Reparar soportes y soldaduras de cañerías exteriores.'
          ],
          reemplazar: [
            'Reemplazar cañerías exteriores dañadas.'
          ]
        }
      }
    ]
  },
  {
    tipo: 'Vástago',
    aliases: ['Vastago', 'vástago'],
    partes: [
      {
        id: 'barra_cromada',
        name: 'Barra cromada',
        actions: {
          reutilizar: [
            'Mantener barra cromada en servicio.',
            'Limpiar componente. Mantener en servicio bajo observación a solicitud del cliente.'
          ],
          reparar: [
            'Solicitar cromado con rectificado previo.',
            'Pulir superficie cromada.'
          ],
          reemplazar: [
            'Fabricar vástago nuevo.',
            'Reemplazar barra cromada.'
          ]
        }
      },
      {
        id: 'cancamo_delantero',
        name: 'Cáncamo delantero',
        actions: {
          reutilizar: [
            'Mantener cáncamo delantero en servicio.'
          ],
          reparar: [
            'Rellenar y barrenar alojamiento de rótula/bocina.',
            'Maquinar caras de cáncamo delantero.'
          ],
          reemplazar: [
            'Fabricar cáncamo delantero nuevo.'
          ]
        }
      },
      {
        id: 'rosca_espiga',
        name: 'Rosca de espiga',
        actions: {
          reutilizar: [
            'Mantener rosca de espiga en servicio.'
          ],
          reparar: [
            'Repasar y calibrar rosca de espiga.'
          ],
          reemplazar: [
            'Fabricar nueva espiga roscada.'
          ]
        }
      },
      {
        id: 'amortiguador_asiento',
        name: 'Zona de amortiguador / asiento',
        actions: {
          reutilizar: [
            'Mantener zona de amortiguador en servicio.'
          ],
          reparar: [
            'Pulir asiento cónico de amortiguación.'
          ],
          reemplazar: [
            'Fabricar nuevo casquillo de amortiguación.'
          ]
        }
      }
    ]
  },
  {
    tipo: 'Pistón / émbolo',
    aliases: ['Pistón', 'Piston', 'Pistón / émbolo', 'Embolo', 'émbolo'],
    partes: [
      {
        id: 'guias_desgaste',
        name: 'Diámetro exterior y guías',
        actions: {
          reutilizar: [
            'Mantener pistón en servicio.'
          ],
          reparar: [
            'Pulir diámetros exteriores de pistón.'
          ],
          reemplazar: [
            'Fabricar pistón nuevo.'
          ]
        }
      },
      {
        id: 'alojamiento_sellos_piston',
        name: 'Alojamientos de sellos',
        actions: {
          reutilizar: [
            'Mantener ranuras de sellos en servicio.'
          ],
          reparar: [
            'Limpiar y acondicionar ranuras de sellos.'
          ],
          reemplazar: [
            'Fabricar pistón nuevo por ranuras deformadas.'
          ]
        }
      },
      {
        id: 'asiento_vastago',
        name: 'Diámetro interior y asiento',
        actions: {
          reutilizar: [
            'Mantener diámetro interior en servicio.'
          ],
          reparar: [
            'Repasar cara de asiento de pistón.'
          ],
          reemplazar: [
            'Fabricar pistón nuevo.'
          ]
        }
      }
    ]
  },
  {
    tipo: 'Tapa principal',
    aliases: ['Tapa delantera', 'Culata delantera', 'Guía de vástago'],
    partes: [
      {
        id: 'guia_interior',
        name: 'Diámetro interior de guía',
        actions: {
          reutilizar: [
            'Mantener diámetro de guía en servicio.'
          ],
          reparar: [
            'Maquinar y embocinar diámetro interior de guía.'
          ],
          reemplazar: [
            'Fabricar tapa delantera nueva.'
          ]
        }
      },
      {
        id: 'alojamiento_sellos_tapa',
        name: 'Alojamientos de sellos y limpiador',
        actions: {
          reutilizar: [
            'Mantener alojamientos de sellos en servicio.'
          ],
          reparar: [
            'Acondicionar alojamiento de limpiador y sellos.'
          ],
          reemplazar: [
            'Fabricar tapa delantera nueva.'
          ]
        }
      },
      {
        id: 'fijacion_tapa',
        name: 'Roscas / perforaciones de fijación',
        actions: {
          reutilizar: [
            'Mantener rosca/perforaciones de fijación en servicio.'
          ],
          reparar: [
            'Repasar rosca de fijación de tapa.'
          ],
          reemplazar: [
            'Fabricar tapa delantera nueva.'
          ]
        }
      }
    ]
  },
  {
    tipo: 'Cuerpo intermedio',
    aliases: ['Cuerpo intermedio', 'Etapa intermedia'],
    partes: [
      {
        id: 'interior_intermedio',
        name: 'Diámetro interior',
        actions: {
          reutilizar: [
            'Mantener tubo interior en servicio.'
          ],
          reparar: [
            'Bruñir diámetro interior de cuerpo intermedio.'
          ],
          reemplazar: [
            'Reemplazar cuerpo intermedio.'
          ]
        }
      },
      {
        id: 'exterior_intermedio',
        name: 'Superficie cromada exterior',
        actions: {
          reutilizar: [
            'Mantener superficie cromada en servicio.'
          ],
          reparar: [
            'Solicitar cromado exterior con rectificado previo.'
          ],
          reemplazar: [
            'Reemplazar cuerpo intermedio.'
          ]
        }
      },
      {
        id: 'topes_collarines',
        name: 'Topes y collarines de retención',
        actions: {
          reutilizar: [
            'Mantener collarines en servicio.'
          ],
          reparar: [
            'Maquinar y calibrar topes de retención.'
          ],
          reemplazar: [
            'Fabricar collarines nuevos.'
          ]
        }
      }
    ]
  },
  {
    tipo: 'Tapa posterior',
    aliases: ['Tapa de fondo', 'Culata posterior', 'Fondo'],
    partes: [
      {
        id: 'base_culata',
        name: 'Base y caras de asiento',
        actions: {
          reutilizar: [
            'Mantener tapa posterior en servicio.'
          ],
          reparar: [
            'Rectificar cara de asiento de tapa posterior.'
          ],
          reemplazar: [
            'Fabricar tapa posterior nueva.'
          ]
        }
      },
      {
        id: 'cancamo_base',
        name: 'Alojamiento de rótula / bocina',
        actions: {
          reutilizar: [
            'Mantener alojamiento en servicio.'
          ],
          reparar: [
            'Rellenar y barrenar alojamiento de rótula/bocina.'
          ],
          reemplazar: [
            'Fabricar oreja/cáncamo nuevo de tapa posterior.'
          ]
        }
      }
    ]
  },
  {
    tipo: 'Sellos y repuestos',
    aliases: ['Kit de sellos', 'Sellos', 'Repuestos'],
    partes: [
      {
        id: 'kit_sellos',
        name: 'Sellos y empaquetaduras',
        actions: {
          reutilizar: [
            'Mantener sellos en servicio bajo condición especial.'
          ],
          reparar: [
            'Acondicionar empaquetaduras reutilizables.'
          ],
          reemplazar: [
            'Reemplazar kit de sellos completo.'
          ]
        }
      },
      {
        id: 'elementos_guia',
        name: 'Bocinas y rótulas',
        actions: {
          reutilizar: [
            'Mantener bocinas y rótulas en servicio.'
          ],
          reparar: [
            'Acondicionar superficie de bocina.'
          ],
          reemplazar: [
            'Reemplazar bocinas de desgaste.',
            'Reemplazar rótula esférica por holgura.'
          ]
        }
      },
      {
        id: 'tornilleria_accesorios',
        name: 'Pernos y accesorios',
        actions: {
          reutilizar: [
            'Mantener pernos en servicio tras inspección.'
          ],
          reparar: [
            'Repasar roscas de pernos reutilizables.'
          ],
          reemplazar: [
            'Reemplazar pernos de fijación por seguridad.'
          ]
        }
      }
    ]
  }
];

/**
 * Busca las partes y acciones definidas para un tipo de componente dado.
 */
export function getPartsForComponent(componentType: string): ComponentPartDefinition[] {
  const norm = (componentType || '').trim().toLowerCase();
  if (!norm) return [];

  const found = CATALOGO_STE100.find((c) => {
    if (c.tipo.toLowerCase() === norm) return true;
    if (c.aliases?.some((a) => a.toLowerCase() === norm || norm.includes(a.toLowerCase()))) return true;
    return false;
  });

  return found ? found.partes : [];
}

/**
 * Valida si un texto cumple estrictamente con los lineamientos ASD-STE100 del catálogo HPI:
 * 1. Máximo 15 palabras.
 * 2. Comienza con verbo en infinitivo o verbo aprobado.
 * 3. No contiene frases de relleno prohibidas.
 */
export function validateSte100Sentence(text: string): { valid: boolean; wordCount: number; errors: string[] } {
  const errors: string[] = [];
  const trimmed = text.trim();
  if (!trimmed) {
    return { valid: false, wordCount: 0, errors: ['Texto vacío'] };
  }

  // Contar palabras
  const words = trimmed.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  if (wordCount > 15) {
    errors.push(`Excede el límite de 15 palabras (${wordCount} palabras): "${trimmed}"`);
  }

  // Validar muletillas prohibidas
  const lower = trimmed.toLowerCase();
  for (const phrase of FORBIDDEN_STE100_PHRASES) {
    if (lower.includes(phrase)) {
      errors.push(`Contiene frase de relleno prohibida "${phrase}": "${trimmed}"`);
    }
  }

  // Validar que comience con verbo aprobado
  const firstWord = words[0].replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ]/g, '');
  const startsWithApproved = APPROVED_STE100_VERBS.some(
    (v) => v.toLowerCase() === firstWord.toLowerCase()
  );
  if (!startsWithApproved) {
    errors.push(`No comienza con verbo técnico aprobado (primera palabra: "${firstWord}"): "${trimmed}"`);
  }

  return {
    valid: errors.length === 0,
    wordCount,
    errors
  };
}
