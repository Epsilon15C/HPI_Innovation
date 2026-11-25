import { localDateISO } from '../../../shared/calendar-date';
import { reconcileAssessmentEdit } from '../services/classificationState';
import {
  ComponenteEvaluado,
  CategoriaComponente,
  TipoCilindro,
  Evaluation,
  FormTab,
  ComponentName,
  ComponentInfo,
} from '../types/hpi';

// Catálogo Maestro Oficial de Componentes Evaluables (CONTEXTO 1.md, punto 8)
export interface DefinicionComponenteCatalogo {
  tipo: string;
  categoria: CategoriaComponente;
  descripcion: string;
}

export const CATALOGO_COMPONENTES_DISPONIBLES: DefinicionComponenteCatalogo[] = [
  // Principales
  {
    tipo: 'Cilindro / camisa',
    categoria: 'Principales',
    descripcion: 'Camisa o tubo principal del cilindro',
  },
  {
    tipo: 'Vástago',
    categoria: 'Principales',
    descripcion: 'Vástago cromado principal o de etapa',
  },
  {
    tipo: 'Tapa principal',
    categoria: 'Principales',
    descripcion: 'Tapa delantera / guía de vástago',
  },
  { tipo: 'Tapa posterior', categoria: 'Principales', descripcion: 'Tapa de fondo o culata' },
  { tipo: 'Pistón / émbolo', categoria: 'Principales', descripcion: 'Pistón porta sellos' },
  {
    tipo: 'Sobre-tapa / Porta-Tapa',
    categoria: 'Principales',
    descripcion: 'Tapa de retención o protección secundaria',
  },
  { tipo: 'Brida roscada', categoria: 'Principales', descripcion: 'Brida de retención' },
  {
    tipo: 'Sellos y repuestos',
    categoria: 'Principales',
    descripcion: 'Conjunto de sellos, empaquetaduras, pernos, conectores y repuestos desmontados',
  },

  // Intermedios (Cilindros telescópicos / multietapa)
  {
    tipo: 'Cuerpo intermedio',
    categoria: 'Intermedios',
    descripcion: 'Cuerpo / camisa de etapa intermedia telescópica',
  },
  { tipo: 'Tapa roscada', categoria: 'Intermedios', descripcion: 'Tapa con acople roscado' },

  // Elementos mecánicos asociados
  {
    tipo: 'Cáncamo',
    categoria: 'Mecánicos',
    descripcion: 'Ojo / oreja de anclaje de cilindro o vástago',
  },
  { tipo: 'Horquilla', categoria: 'Mecánicos', descripcion: 'Horquilla de fijación con pasador' },
  { tipo: 'Rótula', categoria: 'Mecánicos', descripcion: 'Rótula esférica de articulación' },
  { tipo: 'Bocina', categoria: 'Mecánicos', descripcion: 'Bocina de desgaste / buje' },
  {
    tipo: 'Bearing / cojinete',
    categoria: 'Mecánicos',
    descripcion: 'Cojinete de fricción o rodamiento',
  },
  { tipo: 'Brida', categoria: 'Mecánicos', descripcion: 'Brida de montaje o sujeción' },
  { tipo: 'Garra', categoria: 'Mecánicos', descripcion: 'Garra o grapa de fijación' },

  // Conexiones y accesorios
  { tipo: 'Toma', categoria: 'Conexiones', descripcion: 'Puerto / toma hidráulica' },
  {
    tipo: 'Block de tomas',
    categoria: 'Conexiones',
    descripcion: 'Bloque distribuidor o de válvulas integradas',
  },
  { tipo: 'Cañería', categoria: 'Conexiones', descripcion: 'Línea rígida hidráulica de paso' },
  {
    tipo: 'Soporte de cañería',
    categoria: 'Conexiones',
    descripcion: 'Abrazadera o soporte estructural de línea',
  },
  { tipo: 'Tapón', categoria: 'Conexiones', descripcion: 'Tapón de purga o protección' },
  { tipo: 'Perno', categoria: 'Conexiones', descripcion: 'Tornillería / pernos de tapa o culata' },
  { tipo: 'Grasera', categoria: 'Conexiones', descripcion: 'Grasera o punto de lubricación' },

  // Sellado y repuestos
  {
    tipo: 'Kit de sellos',
    categoria: 'Sellado',
    descripcion: 'Conjunto completo de empaquetaduras y o-rings',
  },
  { tipo: 'Limpiador', categoria: 'Sellado', descripcion: 'Sello limpiador / wiper' },
  { tipo: 'O-ring', categoria: 'Sellado', descripcion: 'Sellos toroidales elastoméricos' },
  { tipo: 'Backup', categoria: 'Sellado', descripcion: 'Anillos anti-extrusión' },
  {
    tipo: 'Buffer',
    categoria: 'Sellado',
    descripcion: 'Sello de amortiguación o alivio de presión',
  },
];

export const COMPONENTS: ComponentName[] = [
  'Cilindro',
  'Vástago',
  'Tapa principal',
  'Pistón',
  'Sellos y repuestos',
];

/**
 * Normaliza el código CIL según la regla aprobada:
 * - Quita espacios en blanco de los extremos (trim).
 * - Comparación insensible a mayúsculas/minúsculas (uppercase).
 * - PRESERVA guiones, ceros a la izquierda y espacios internos.
 */
export function normalizeCil(cil: string): string {
  if (!cil) return '';
  return cil.trim().toUpperCase();
}

/**
 * Normaliza la Orden de Trabajo (OT):
 * - Extrae el número correlativo continuo (ej. '2045', 'OT-2045', 'OT 2045' -> '2045').
 * - Preserva mayúsculas y quita espacios en blanco.
 */
export function normalizeOt(ot: string): string {
  if (!ot) return '';
  const trimmed = ot.trim().toUpperCase();
  // Si viene con prefijo 'OT-', 'OT ', 'OT_', 'OT', se limpia para uniformizar al número puro
  const stripped = trimmed.replace(/^OT\s*[-_]?\s*/i, '');
  return stripped || trimmed;
}

/**
 * Calcula el siguiente código CIL automático para una OT dada:
 * - Si no hay ninguna evaluación con esa OT, asigna 'CIL-01' por defecto.
 * - Si bajo la misma OT ya existe una evaluación con 'CIL-01', asigna 'CIL-02', 'CIL-03', etc.
 * - El evaluador no tiene que escribirlo ni preocuparse por él.
 */
export function getNextCilForOt(records: Evaluation[], ot: string, currentEvalId?: string): string {
  const normOt = normalizeOt(ot);
  if (!normOt) return 'CIL-01';

  // Buscar otras evaluaciones registradas con la misma OT normalizada
  const existingWithOt = records.filter(
    (r) => (!currentEvalId || r.id !== currentEvalId) && normalizeOt(r.ot) === normOt,
  );

  if (existingWithOt.length === 0) {
    return 'CIL-01';
  }

  // Extraer los correlativos numéricos de CIL ya utilizados
  const usedNumbers = new Set<number>();
  for (const r of existingWithOt) {
    const match = (r.cil || '').match(/(\d+)/);
    if (match) {
      usedNumbers.add(parseInt(match[1], 10));
    }
  }

  // Asignar el siguiente correlativo libre (1 -> CIL-01, 2 -> CIL-02, etc.)
  let nextNum = 1;
  while (usedNumbers.has(nextNum)) {
    nextNum++;
  }

  return `CIL-${String(nextNum).padStart(2, '0')}`;
}

/**
 * Crea una nueva instancia de ComponenteEvaluado
 */
export function crearComponenteEvaluado(
  tipo: string,
  categoria: CategoriaComponente = 'Principales',
  posicion: string = '',
): ComponenteEvaluado {
  return {
    id:
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : 'comp-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
    tipo,
    categoria,
    posicion,
    fotos: [],
    comentario: '',
    recomendacion: '',
  };
}

/**
 * Genera el preset inteligente de componentes según el Tipo de Cilindro y Número de Etapas
 * (CONTEXTO 1.md, puntos 5 y 8)
 */
export function generarPresetComponentes(
  tipoCilindro: TipoCilindro,
  numeroEtapas: number = 1,
): ComponenteEvaluado[] {
  if (tipoCilindro === 'Cilindro hidráulico telescópico / multietapa') {
    const lista: ComponenteEvaluado[] = [];
    const etapas = Math.max(2, numeroEtapas || 2);

    // 1. Cilindro / Camisa exterior (Etapa 1 o Base)
    lista.push(
      crearComponenteEvaluado('Cilindro / camisa', 'Principales', 'Exterior / Camisa base'),
    );

    // 2. Cuerpos intermedios, tapas principales y sobre-tapas por cada etapa intermedia
    for (let i = 1; i < etapas; i++) {
      lista.push(crearComponenteEvaluado('Cuerpo intermedio', 'Intermedios', `Etapa ${i}`));
      lista.push(crearComponenteEvaluado(`Tapa principal ${i}`, 'Principales', `Etapa ${i}`));
      lista.push(
        crearComponenteEvaluado(`Sobre-tapa / Porta-Tapa ${i}`, 'Principales', `Etapa ${i}`),
      );
    }

    // 3. Vástago final y su tapa/sobre-tapa de la última etapa
    lista.push(crearComponenteEvaluado('Vástago', 'Principales', `Etapa final (${etapas})`));
    lista.push(
      crearComponenteEvaluado(`Tapa principal ${etapas}`, 'Principales', `Etapa ${etapas}`),
    );
    lista.push(
      crearComponenteEvaluado(
        `Sobre-tapa / Porta-Tapa ${etapas}`,
        'Principales',
        `Etapa ${etapas}`,
      ),
    );

    // 4. Pistones
    lista.push(crearComponenteEvaluado('Pistón / émbolo', 'Principales', 'Pistón conjunto'));

    // 5. Sellos y repuestos (sección oficial 5.5 HPI-OP-F004)
    lista.push(
      crearComponenteEvaluado(
        'Sellos y repuestos',
        'Principales',
        `Sellos, pernos y repuestos multietapa (${etapas} etapas)`,
      ),
    );

    return lista;
  }

  if (tipoCilindro === 'Cilindro neumático') {
    return [
      crearComponenteEvaluado('Cilindro / camisa', 'Principales', 'Tubo neumático'),
      crearComponenteEvaluado('Vástago', 'Principales', 'Vástago'),
      crearComponenteEvaluado('Tapa delantera', 'Principales', 'Tapa delantera con amortiguación'),
      crearComponenteEvaluado('Tapa trasera', 'Principales', 'Tapa posterior'),
      crearComponenteEvaluado('Pistón / émbolo', 'Principales', 'Pistón neumático'),
      crearComponenteEvaluado('Sellos y repuestos', 'Principales', 'Sellos, empaques y repuestos'),
    ];
  }

  if (tipoCilindro === 'Cilindro especial') {
    return [
      crearComponenteEvaluado('Cilindro / camisa', 'Principales', 'Cuerpo principal'),
      crearComponenteEvaluado('Vástago', 'Principales', 'Vástago'),
      crearComponenteEvaluado('Tapa principal', 'Principales', 'Tapa'),
      crearComponenteEvaluado('Pistón / émbolo', 'Principales', 'Pistón'),
      crearComponenteEvaluado('Sellos y repuestos', 'Principales', 'Sellos, pernos y repuestos'),
    ];
  }

  // Por defecto: Cilindro hidráulico simple (5 secciones oficiales HPI-OP-F004)
  return [
    crearComponenteEvaluado('Cilindro / camisa', 'Principales', ''),
    crearComponenteEvaluado('Vástago', 'Principales', ''),
    crearComponenteEvaluado('Tapa principal', 'Principales', ''),
    crearComponenteEvaluado('Pistón / émbolo', 'Principales', ''),
    crearComponenteEvaluado('Sellos y repuestos', 'Principales', ''),
  ];
}

/**
 * Formatea el nombre visual del componente evitando redundancias obvias:
 * - "Cilindro / camisa" + "Camisa" -> "Cilindro / camisa"
 * - "Vástago" + "Vástago" -> "Vástago"
 * - "Tapa principal" + "Tapa delantera" -> "Tapa principal"
 * - "Pistón / émbolo" + "Pistón" -> "Pistón / émbolo"
 * - "Sellos y repuestos" + "Sellos, pernos y repuestos" -> "Sellos y repuestos"
 * Si la posición aporta diferenciación real (ej. "Etapa 1", "Posterior", "Horquilla"), se conserva: "tipo · posicion".
 */
export function formatComponentLabel(tipo: string, posicion?: string): string {
  if (!posicion || !posicion.trim()) return tipo;

  const normalize = (s: string) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toLowerCase();

  const normTipo = normalize(tipo);
  const normPos = normalize(posicion);

  if (normTipo === normPos || normTipo.includes(normPos) || normPos.includes(normTipo)) {
    return tipo;
  }

  // Redundancias típicas de familias de cilindros hidráulicos
  if (normTipo.includes('tapa') && normPos.includes('tapa')) return tipo;
  if (normTipo.includes('piston') && normPos.includes('piston')) return tipo;
  if (normTipo.includes('camisa') && normPos.includes('camisa')) return tipo;
  if (normTipo.includes('vastago') && normPos.includes('vastago')) return tipo;
  if (normTipo.includes('sello') && normPos.includes('sello')) return tipo;

  return `${tipo} · ${posicion}`;
}

/**
 * Convierte componentesEvaluados dinámicos al mapa tradicional para compatibilidad
 */
export function syncLegacyComponentsMap(
  componentesEvaluados: ComponenteEvaluado[],
): Record<string, ComponentInfo> {
  const result: Record<string, ComponentInfo> = {};

  // Buscar equivalencias para los 5 nombres fijos
  const findComp = (matchKeywords: string[]) => {
    return componentesEvaluados.find((c) =>
      matchKeywords.some((k) => c.tipo.toLowerCase().includes(k.toLowerCase())),
    );
  };

  const cil = findComp(['Cilindro', 'camisa']);
  const vas = findComp(['Vástago']);
  const tap = findComp(['Tapa principal', 'Tapa']);
  const pis = findComp(['Pistón', 'émbolo']);
  const sel = findComp(['Sellos y repuestos', 'Kit de sellos', 'Sellos']);

  result['Cilindro'] = {
    fotos: cil?.fotos || [],
    comentario: cil?.comentario || '',
    recomendacion: cil?.recomendacion || '',
  };
  result['Vástago'] = {
    fotos: vas?.fotos || [],
    comentario: vas?.comentario || '',
    recomendacion: vas?.recomendacion || '',
  };
  result['Tapa principal'] = {
    fotos: tap?.fotos || [],
    comentario: tap?.comentario || '',
    recomendacion: tap?.recomendacion || '',
  };
  result['Pistón'] = {
    fotos: pis?.fotos || [],
    comentario: pis?.comentario || '',
    recomendacion: pis?.recomendacion || '',
  };
  result['Sellos y repuestos'] = {
    fotos: sel?.fotos || [],
    comentario: sel?.comentario || '',
    recomendacion: sel?.recomendacion || '',
  };

  return result;
}

/**
 * Genera la estructura vacía para compatibilidad legacy
 */
export function createEmptyComponents(): Record<string, ComponentInfo> {
  return Object.fromEntries(
    COMPONENTS.map((k) => [k, { fotos: [], comentario: '', recomendacion: '' }]),
  );
}

/**
 * Crea un borrador con UUID y una referencia EV correlativa dentro de esta copia local.
 */
export function createEmptyEvaluation(_existingRecords: Evaluation[] = []): Evaluation {
  const tipoCilindro: TipoCilindro = 'Cilindro hidráulico simple';
  const numeroEtapas = 1;
  const componentesEvaluados = generarPresetComponentes(tipoCilindro, numeroEtapas);

  // El código oficial INF es generado por la base de datos.

  return {
    id:
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : 'eval-' + Date.now(),
    ot: '',
    cliente: '',
    fecha: localDateISO(),
    atencion: '',
    referencia: '',
    guia: '',
    descripcion: '',
    modelo: '',
    marca: '',
    aplicacion: '',
    serie: '',
    parte: '',
    horas: '',

    tipoCilindro,
    numeroEtapas,

    maquinaDescripcion: '',
    maquinaModelo: '',
    maquinaMarca: '',
    maquinaSerie: '',
    maquinaReferencia: '',
    horometro: '',
    estado: 'Borrador',
    revision: 1,
    recepcionFoto: null,
    recepcionComentario: 'Componente ingresa a instalaciones de HPI.',

    componentesEvaluados,
    componentes: syncLegacyComponentsMap(componentesEvaluados),

    repuestos: [],
    trabajos: [],
    conclusiones: [],
    dimensiones: {},
    docx: '',
    pdf: '',
    motivo: '',
    emitidos: [],
  };
}

/**
 * Evalúa los requisitos mínimos para enviar a revisión según el formato oficial HPI-OP-F004:
 * - 1. Datos generales completos
 * - 2. Datos del componente principal (incluyendo Tipo de cilindro)
 * - 3. Datos de la máquina
 * - 4. Recepción: Fotografía obligatoria (D-HPI-028)
 * - 5. Componentes evaluados: al menos 1 componente, y CADA componente debe tener al menos 2 fotos, comentario y recomendación
 * - 7. Repuestos: al menos 1
 * - 8. Maquinados: al menos 1
 * - 9. Conclusiones: al menos 1
 */
export function generalStepProgress(r: Evaluation): {
  complete: boolean;
  missing: string[];
  filled: number;
  total: number;
} {
  const missing = getMissingRequirements(r).filter((item) => /^[1-3]\./.test(item));
  return { complete: missing.length === 0, missing, filled: 11 - missing.length, total: 11 };
}

export const evaluationTabs = [
  ['generales', 'Información general'],
  ['componentes', 'Componentes evaluados'],
  ['dimensiones', 'Control dimensional'],
  ['repuestos', 'Repuestos y cierre'],
  ['documentos', 'Gestión documental'],
  ['cad', 'Modelo 3D (CAD)'],
] as const satisfies readonly (readonly [FormTab, string])[];

export function formStepProgress(
  r: Evaluation,
  step: string,
): { complete: boolean; missing: string[]; next: FormTab | null; automatic: boolean } {
  const all = getMissingRequirements(r);
  const missing =
    step === 'generales'
      ? generalStepProgress(r).missing
      : step === 'componentes'
        ? all.filter((item) => /^[45]\./.test(item) || item.includes('(#'))
        : step === 'repuestos'
          ? all.filter((item) => /^[7-9]\./.test(item))
          : step === 'documentos'
            ? !r.pdf?.trim()
              ? ['Cargar el informe final en formato PDF']
              : []
            : [];
  const index = evaluationTabs.findIndex(([id]) => id === step);
  const next = index < 0 ? null : (evaluationTabs[index + 1]?.[0] ?? null);
  return { complete: missing.length === 0, missing, next, automatic: false };
}

export function formStepSummary(r: Evaluation, step: string): string[] {
  const comps = r.componentesEvaluados || [];
  if (step === 'generales')
    return [
      r.ot ? `OT ${r.ot}` : 'OT pendiente',
      r.cliente || 'Cliente pendiente',
      [r.descripcion, r.marca, r.modelo].filter(Boolean).join(' · ') || 'Componente pendiente',
      [r.maquinaDescripcion, r.maquinaModelo].filter(Boolean).join(' · ') || 'Máquina pendiente',
    ];
  if (step === 'componentes')
    return [
      r.recepcionFoto?.dataUrl ? 'Foto de llegada cargada' : 'Foto de llegada pendiente',
      `${comps.length} componentes`,
      `${comps.reduce((n, c) => n + c.fotos.length, 0)} fotografías`,
    ];
  if (step === 'dimensiones') {
    const readings = Object.values(r.dimensiones || {})
      .flatMap((rows) => Object.values(rows))
      .filter((value) => String(value).trim());
    return [
      readings.length ? `${readings.length} lecturas registradas` : 'Sin lecturas registradas',
      'Unidades según ingreso manual',
    ];
  }
  if (step === 'repuestos') {
    const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
    return [
      count(r.repuestos.filter((s) => s.descripcion.trim()).length, 'repuesto', 'repuestos'),
      count(r.trabajos.filter((t) => t.trim()).length, 'trabajo', 'trabajos'),
      count(r.conclusiones.filter((t) => t.trim()).length, 'conclusión', 'conclusiones'),
    ];
  }
  if (step === 'documentos') {
    return [
      r.docxBaseGenerado ? `Word base: ${r.docxBaseGenerado}` : 'Word base pendiente',
      r.pdf ? `PDF oficial: ${r.pdf}` : 'PDF pendiente de carga',
    ];
  }
  if (step === 'cad') {
    return [
      r.cadModel
        ? `Ensamble 3D: ${r.cadModel.filename}`
        : 'Modelo CAD opcional (respaldo esquemático activo)',
      r.cadModel?.software || 'Autodesk Inventor',
    ];
  }
  const missing = getMissingRequirements(r);
  return [
    missing.length ? `${missing.length} requisitos pendientes` : 'Requisitos mínimos completos',
    'Pendiente de revisión técnica',
  ];
}

export function patchEvaluationComponent(
  latest: Evaluation,
  id: string,
  patch:
    Partial<ComponenteEvaluado> | ((component: ComponenteEvaluado) => Partial<ComponenteEvaluado>),
): Partial<Evaluation> {
  const updated = latest.componentesEvaluados.map((c) =>
    c.id === id ? { ...c, ...(typeof patch === 'function' ? patch(c) : patch) } : c,
  );
  const next = reconcileAssessmentEdit(latest, { ...latest, componentesEvaluados: updated });
  return {
    componentesEvaluados: next.componentesEvaluados,
    componentes: syncLegacyComponentsMap(next.componentesEvaluados),
    assemblyView: next.assemblyView,
    workClassificationRunId: next.workClassificationRunId,
  };
}

export function getMissingRequirements(r: Evaluation): string[] {
  const missing: string[] = [];

  // 1. Datos Generales (6 campos oficiales)
  if (!r.cliente?.trim()) missing.push('1. Cliente o razón social');
  if (!r.ot?.trim()) missing.push('1. Orden de Trabajo (OT)');
  if (!r.fecha?.trim()) missing.push('1. Fecha de evaluación');

  // 2. Datos del Componente
  if (!r.descripcion?.trim()) missing.push('2. Descripción del componente');
  if (!r.modelo?.trim()) missing.push('2. Modelo del componente');
  if (!r.marca?.trim()) missing.push('2. Marca del componente');
  if (!r.aplicacion?.trim()) missing.push('2. Aplicación del componente');
  if (!r.tipoCilindro) missing.push('2. Tipo de cilindro clasificado');

  // 3. Datos de la Máquina
  if (!r.maquinaDescripcion?.trim()) missing.push('3. Descripción de la máquina');
  if (!r.maquinaModelo?.trim()) missing.push('3. Modelo de la máquina');
  if (!r.maquinaMarca?.trim()) missing.push('3. Marca de la máquina');

  // 4. Recepción: Fotografía obligatoria (Decisión D-HPI-028)
  if (!r.recepcionFoto?.dataUrl) {
    missing.push('4. Recepción: Fotografía obligatoria del cilindro al ingresar');
  }

  // 5. Componentes evaluados dinámicos
  const comps = r.componentesEvaluados || [];
  if (comps.length === 0) {
    missing.push('5. Componentes: Debe registrar al menos un componente evaluado');
  } else {
    comps.forEach((c, idx) => {
      const nombreVisible = c.posicion ? `${c.tipo} (${c.posicion})` : c.tipo;
      if (c.fotos.length < 2) {
        missing.push(`${nombreVisible} (#${idx + 1}): mínimo 2 fotografías`);
      }
      if (!c.comentario?.trim()) {
        missing.push(`${nombreVisible} (#${idx + 1}): comentario u observación técnica`);
      }
      if (!c.recomendacion?.trim()) {
        missing.push(`${nombreVisible} (#${idx + 1}): recomendación técnica`);
      }
    });
  }

  // 7. Repuestos
  if (!r.repuestos || !r.repuestos.some((s) => s.descripcion?.trim())) {
    missing.push(
      '7. Listado de repuestos: Al menos 1 repuesto con descripción (campos: Ítem, Descripción, N/P, Cant.)',
    );
  }

  // 8. Maquinados y recuperaciones
  if (!r.trabajos || !r.trabajos.some((t) => t?.trim())) {
    missing.push('8. Maquinados y recuperaciones (al menos 1 trabajo)');
  }

  // 9. Conclusiones
  if (!r.conclusiones || !r.conclusiones.some((c) => c?.trim())) {
    missing.push('9. Conclusiones (al menos 1 conclusión técnica)');
  }

  return missing;
}

/**
 * La identidad de cada evaluación es su UUID; EV es una referencia histórica/local.
 * Múltiples evaluaciones pueden compartir legítimamente la misma OT si el cliente trajo más de un cilindro.
 */
export function findDuplicateEvaluation(
  _records: Evaluation[],
  _current: Evaluation,
): Evaluation | undefined {
  // Una OT compartida no demuestra duplicidad: puede contener varios cilindros/informes.
  return undefined;
}

// Compatibility for the retained main document/stepper views; editor has five capture tabs.
export function getDetailedMissingRequirements(
  report: Evaluation,
): import('../types/hpi').MissingRequirementItem[] {
  return evaluationTabs.flatMap(([tab]) =>
    formStepProgress(report, tab).missing.map((label, index) => ({
      id: tab + '-' + index,
      label,
      sectionTitle: tab,
      tab,
    })),
  );
}
export function cloneEvaluationAsTwin(
  source: Evaluation,
  records: Evaluation[],
  newOt?: string,
): Evaluation {
  const fresh = createEmptyEvaluation(records);
  return {
    ...fresh,
    ot: newOt ?? source.ot,
    cliente: source.cliente,
    atencion: source.atencion,
    descripcion: source.descripcion,
    modelo: source.modelo,
    marca: source.marca,
    tipoCilindro: source.tipoCilindro,
    numeroEtapas: source.numeroEtapas,
    maquinaDescripcion: source.maquinaDescripcion,
    maquinaMarca: source.maquinaMarca,
    maquinaModelo: source.maquinaModelo,
    customerId: source.customerId,
    customerSnapshot: source.customerSnapshot,
    contactSnapshot: source.contactSnapshot,
    ...(newOt && newOt !== source.ot
      ? {}
      : {
          workOrderId: source.workOrderId,
          workOrderOrigin: source.workOrderOrigin,
          workOrderBulletins: source.workOrderBulletins,
        }),
    componentesEvaluados: source.componentesEvaluados.map((c) => ({
      ...crearComponenteEvaluado(c.tipo, c.categoria),
      posicion: c.posicion,
    })),
  };
}
