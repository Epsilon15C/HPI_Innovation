import { 
  ComponenteEvaluado, 
  CategoriaComponente, 
  TipoCilindro, 
  Evaluation, 
  ComponentName, 
  ComponentInfo,
  MissingRequirementItem
} from '../types/hpi';

// Catálogo Maestro Oficial de Componentes Evaluables (CONTEXTO 1.md, punto 8)
export interface DefinicionComponenteCatalogo {
  tipo: string;
  categoria: CategoriaComponente;
  descripcion: string;
}

export const CATALOGO_COMPONENTES_DISPONIBLES: DefinicionComponenteCatalogo[] = [
  // Principales
  { tipo: 'Cilindro / camisa', categoria: 'Principales', descripcion: 'Camisa o tubo principal del cilindro' },
  { tipo: 'Vástago', categoria: 'Principales', descripcion: 'Vástago cromado principal o de etapa' },
  { tipo: 'Tapa principal', categoria: 'Principales', descripcion: 'Tapa delantera / guía de vástago' },
  { tipo: 'Tapa posterior', categoria: 'Principales', descripcion: 'Tapa de fondo o culata' },
  { tipo: 'Pistón / émbolo', categoria: 'Principales', descripcion: 'Pistón porta sellos' },
  { tipo: 'Sellos y repuestos', categoria: 'Principales', descripcion: 'Conjunto de sellos, empaquetaduras, pernos, conectores y repuestos desmontados' },

  // Intermedios (Cilindros telescópicos / multietapa)
  { tipo: 'Cuerpo intermedio', categoria: 'Intermedios', descripcion: 'Cuerpo / camisa de etapa intermedia telescópica' },
  { tipo: 'Tapa de cuerpo', categoria: 'Intermedios', descripcion: 'Tapa de guiado de cuerpo telescópico' },
  { tipo: 'Tapa roscada', categoria: 'Intermedios', descripcion: 'Tapa con acople roscado' },
  { tipo: 'Sobretapa', categoria: 'Intermedios', descripcion: 'Tapa de retención o protección secundaria' },
  { tipo: 'Anillo porta sello', categoria: 'Intermedios', descripcion: 'Anillo intermedio de retención de empaquetadura' },

  // Elementos mecánicos asociados
  { tipo: 'Cáncamo', categoria: 'Mecánicos', descripcion: 'Ojo / oreja de anclaje de cilindro o vástago' },
  { tipo: 'Horquilla', categoria: 'Mecánicos', descripcion: 'Horquilla de fijación con pasador' },
  { tipo: 'Rótula', categoria: 'Mecánicos', descripcion: 'Rótula esférica de articulación' },
  { tipo: 'Bocina', categoria: 'Mecánicos', descripcion: 'Bocina de desgaste / buje' },
  { tipo: 'Bearing / cojinete', categoria: 'Mecánicos', descripcion: 'Cojinete de fricción o rodamiento' },
  { tipo: 'Brida', categoria: 'Mecánicos', descripcion: 'Brida de montaje o sujeción' },
  { tipo: 'Garra', categoria: 'Mecánicos', descripcion: 'Garra o grapa de fijación' },

  // Conexiones y accesorios
  { tipo: 'Toma', categoria: 'Conexiones', descripcion: 'Puerto / toma hidráulica' },
  { tipo: 'Block de tomas', categoria: 'Conexiones', descripcion: 'Bloque distribuidor o de válvulas integradas' },
  { tipo: 'Cañería', categoria: 'Conexiones', descripcion: 'Línea rígida hidráulica de paso' },
  { tipo: 'Soporte de cañería', categoria: 'Conexiones', descripcion: 'Abrazadera o soporte estructural de línea' },
  { tipo: 'Tapón', categoria: 'Conexiones', descripcion: 'Tapón de purga o protección' },
  { tipo: 'Perno', categoria: 'Conexiones', descripcion: 'Tornillería / pernos de tapa o culata' },
  { tipo: 'Grasera', categoria: 'Conexiones', descripcion: 'Grasera o punto de lubricación' },

  // Sellado y repuestos
  { tipo: 'Kit de sellos', categoria: 'Sellado', descripcion: 'Conjunto completo de empaquetaduras y o-rings' },
  { tipo: 'Limpiador', categoria: 'Sellado', descripcion: 'Sello limpiador / wiper' },
  { tipo: 'O-ring', categoria: 'Sellado', descripcion: 'Sellos toroidales elastoméricos' },
  { tipo: 'Backup', categoria: 'Sellado', descripcion: 'Anillos anti-extrusión' },
  { tipo: 'Buffer', categoria: 'Sellado', descripcion: 'Sello de amortiguación o alivio de presión' }
];

export const COMPONENTS: ComponentName[] = [
  'Cilindro',
  'Vástago',
  'Tapa principal',
  'Pistón',
  'Sellos y repuestos'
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
export function getNextCilForOt(
  records: Evaluation[],
  ot: string,
  currentEvalId?: string
): string {
  const normOt = normalizeOt(ot);
  if (!normOt) return 'CIL-01';

  // Buscar otras evaluaciones registradas con la misma OT normalizada
  const existingWithOt = records.filter(r => 
    (!currentEvalId || r.id !== currentEvalId) &&
    normalizeOt(r.ot) === normOt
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
  posicion: string = ''
): ComponenteEvaluado {
  return {
    id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : 'comp-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
    tipo,
    categoria,
    posicion,
    fotos: [],
    comentario: '',
    recomendacion: ''
  };
}

/**
 * Genera el preset inteligente de componentes según el Tipo de Cilindro y Número de Etapas
 * (CONTEXTO 1.md, puntos 5 y 8)
 */
export function generarPresetComponentes(
  tipoCilindro: TipoCilindro,
  numeroEtapas: number = 1
): ComponenteEvaluado[] {
  if (tipoCilindro === 'Cilindro hidráulico telescópico / multietapa') {
    const lista: ComponenteEvaluado[] = [];
    const etapas = Math.max(2, numeroEtapas || 2);

    // 1. Cilindro / Camisa exterior (Etapa 1 o Base)
    lista.push(crearComponenteEvaluado('Cilindro / camisa', 'Principales', 'Exterior / Camisa base'));

    // 2. Cuerpos intermedios según etapas (Etapas intermedias)
    for (let i = 1; i < etapas; i++) {
      lista.push(crearComponenteEvaluado('Cuerpo intermedio', 'Intermedios', `Etapa ${i}`));
      lista.push(crearComponenteEvaluado('Tapa de cuerpo', 'Intermedios', `Tapa etapa ${i}`));
    }

    // 3. Vástago final
    lista.push(crearComponenteEvaluado('Vástago', 'Principales', `Etapa final (${etapas})`));

    // 4. Tapas y pistones
    lista.push(crearComponenteEvaluado('Tapa principal', 'Principales', 'Tapa exterior'));
    lista.push(crearComponenteEvaluado('Pistón / émbolo', 'Principales', 'Pistón conjunto'));

    // 5. Sellos y repuestos (sección oficial 5.5 HPI-OP-F004)
    lista.push(crearComponenteEvaluado('Sellos y repuestos', 'Principales', `Sellos, pernos y repuestos multietapa (${etapas} etapas)`));

    return lista;
  }

  if (tipoCilindro === 'Cilindro neumático') {
    return [
      crearComponenteEvaluado('Cilindro / camisa', 'Principales', 'Tubo neumático'),
      crearComponenteEvaluado('Vástago', 'Principales', 'Vástago'),
      crearComponenteEvaluado('Tapa delantera', 'Principales', 'Tapa delantera con amortiguación'),
      crearComponenteEvaluado('Tapa trasera', 'Principales', 'Tapa posterior'),
      crearComponenteEvaluado('Pistón / émbolo', 'Principales', 'Pistón neumático'),
      crearComponenteEvaluado('Sellos y repuestos', 'Principales', 'Sellos, empaques y repuestos')
    ];
  }

  if (tipoCilindro === 'Cilindro especial') {
    return [
      crearComponenteEvaluado('Cilindro / camisa', 'Principales', 'Cuerpo principal'),
      crearComponenteEvaluado('Vástago', 'Principales', 'Vástago'),
      crearComponenteEvaluado('Tapa principal', 'Principales', 'Tapa'),
      crearComponenteEvaluado('Pistón / émbolo', 'Principales', 'Pistón'),
      crearComponenteEvaluado('Sellos y repuestos', 'Principales', 'Sellos, pernos y repuestos')
    ];
  }

  // Por defecto: Cilindro hidráulico simple (5 secciones oficiales HPI-OP-F004)
  return [
    crearComponenteEvaluado('Cilindro / camisa', 'Principales', 'Camisa'),
    crearComponenteEvaluado('Vástago', 'Principales', 'Vástago'),
    crearComponenteEvaluado('Tapa principal', 'Principales', 'Tapa delantera'),
    crearComponenteEvaluado('Pistón / émbolo', 'Principales', 'Pistón'),
    crearComponenteEvaluado('Sellos y repuestos', 'Principales', 'Sellos, pernos y repuestos')
  ];
}

/**
 * Convierte componentesEvaluados dinámicos al mapa tradicional para compatibilidad
 */
export function syncLegacyComponentsMap(
  componentesEvaluados: ComponenteEvaluado[]
): Record<string, ComponentInfo> {
  const result: Record<string, ComponentInfo> = {};
  
  // Buscar equivalencias para los 5 nombres fijos
  const findComp = (matchKeywords: string[]) => {
    return componentesEvaluados.find(c => 
      matchKeywords.some(k => c.tipo.toLowerCase().includes(k.toLowerCase()))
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
    recomendacion: cil?.recomendacion || ''
  };
  result['Vástago'] = {
    fotos: vas?.fotos || [],
    comentario: vas?.comentario || '',
    recomendacion: vas?.recomendacion || ''
  };
  result['Tapa principal'] = {
    fotos: tap?.fotos || [],
    comentario: tap?.comentario || '',
    recomendacion: tap?.recomendacion || ''
  };
  result['Pistón'] = {
    fotos: pis?.fotos || [],
    comentario: pis?.comentario || '',
    recomendacion: pis?.recomendacion || ''
  };
  result['Sellos y repuestos'] = {
    fotos: sel?.fotos || [],
    comentario: sel?.comentario || '',
    recomendacion: sel?.recomendacion || ''
  };

  return result;
}

/**
 * Genera la estructura vacía para compatibilidad legacy
 */
export function createEmptyComponents(): Record<string, ComponentInfo> {
  return Object.fromEntries(
    COMPONENTS.map(k => [k, { fotos: [], comentario: '', recomendacion: '' }])
  );
}

/**
 * Genera el identificador correlativo único universal EV-XXXX.
 */
export function generateNextEvId(existingRecords: Evaluation[] = []): string {
  let nextNum = 1;
  if (existingRecords && existingRecords.length > 0) {
    for (const r of existingRecords) {
      const match = (r.ev || '').match(/(\d+)/);
      if (match) {
        const num = parseInt(match[1], 10);
        if (num >= nextNum) nextNum = num + 1;
      }
    }
  }
  return `EV-${String(nextNum).padStart(4, '0')}`;
}

/**
 * Crea una evaluación vacía en estado 'Borrador' con su código único general EV-XXXX.
 */
export function createEmptyEvaluation(existingRecords: Evaluation[] = []): Evaluation {
  const tipoCilindro: TipoCilindro = 'Cilindro hidráulico simple';
  const numeroEtapas = 1;
  const componentesEvaluados = generarPresetComponentes(tipoCilindro, numeroEtapas);
  const ev = generateNextEvId(existingRecords);

  return {
    id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : 'eval-' + Date.now(),
    ev,
    ot: '',
    cliente: '',
    fecha: new Date().toISOString().split('T')[0],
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
    horometro: '',
    estado: 'Borrador',
    revision: 1,
    recepcionFoto: null,

    componentesEvaluados,
    componentes: syncLegacyComponentsMap(componentesEvaluados),

    repuestos: [],
    trabajos: [],
    conclusiones: [],
    dimensiones: {},
    docx: '',
    pdf: '',
    docxBaseGenerado: '',
    docxBaseFecha: '',
    motivo: '',
    emitidos: []
  };
}

/**
 * Clona una evaluación existente como cilindro gemelo o plantilla reutilizable (Fase 3).
 * Conserva: Datos de cliente, máquina, arquitectura (tipo, etapas) y la estructura de componentes evaluados.
 * Reinicia: ID único (EV-XXXX), OT (opcional), fotos (Recepción y componentes limpias), fecha actual, estado Borrador y documentos.
 */
export function cloneEvaluationAsTwin(
  source: Evaluation,
  existingRecords: Evaluation[] = [],
  newOt?: string
): Evaluation {
  const ev = generateNextEvId(existingRecords);

  // Clonar componentes evaluados creando nuevos IDs y reseteando fotos
  const clonedComps: ComponenteEvaluado[] = (source.componentesEvaluados || []).map(c => ({
    ...c,
    id: 'comp-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7),
    fotos: [], // Fotos limpias: cada cilindro físico debe tener sus evidencias propias
    comentario: '',
    recomendacion: ''
  }));

  return {
    id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : 'eval-' + Date.now(),
    ev,
    ot: newOt !== undefined ? newOt : source.ot,
    cliente: source.cliente || '',
    fecha: new Date().toISOString().split('T')[0],
    atencion: source.atencion || '',
    referencia: source.referencia || '',
    guia: source.guia || '',
    descripcion: source.descripcion || '',
    modelo: source.modelo || '',
    marca: source.marca || '',
    aplicacion: source.aplicacion || '',
    serie: source.serie || '',
    parte: source.parte || '',
    horas: source.horas || '',

    tipoCilindro: source.tipoCilindro || 'Cilindro hidráulico simple',
    numeroEtapas: source.numeroEtapas || 1,

    maquinaDescripcion: source.maquinaDescripcion || '',
    maquinaModelo: source.maquinaModelo || '',
    maquinaMarca: source.maquinaMarca || '',
    maquinaSerie: source.maquinaSerie || '',
    horometro: source.horometro || '',

    estado: 'Borrador',
    revision: 1,
    recepcionFoto: null,

    componentesEvaluados: clonedComps,
    componentes: syncLegacyComponentsMap(clonedComps),

    galeriaFotos: [],
    repuestos: [],
    trabajos: [],
    conclusiones: [],
    dimensiones: {},
    docx: '',
    pdf: '',
    docxBaseGenerado: '',
    docxBaseFecha: '',
    motivo: '',
    emitidos: []
  };
}

/**
 * Evalúa los requisitos mínimos para enviar a revisión según el formato oficial HPI-OP-F004:
 * - 1. Datos generales completos
 * - 2. Datos del componente principal (incluyendo Tipo de cilindro)
 * - 3. Datos de la máquina
 * - 4. Recepción: Fotografía obligatoria (D-HPI-028)
 * - 5. Componentes evaluados: al menos 1 componente, y CADA componente debe tener de 2 a 6 fotos, comentario y recomendación
 * - 7. Repuestos: al menos 1
 * - 8. Maquinados: al menos 1
 * - 9. Conclusiones: al menos 1
 */
/**
 * Evalúa los requisitos mínimos para enviar a revisión según el formato oficial HPI-OP-F004
 * y los estructura con metadata detallada para navegación interactiva 1-Click (Fase 2).
 */
export function getDetailedMissingRequirements(r: Evaluation): MissingRequirementItem[] {
  const missing: MissingRequirementItem[] = [];

  // 1. Datos Generales (6 campos oficiales)
  if (!r.cliente?.trim()) {
    missing.push({
      id: 'req-cliente',
      label: '1. Cliente o razón social',
      sectionTitle: '1. Datos Generales',
      tab: 'generales',
      targetId: 'field-cliente'
    });
  }
  if (!r.ot?.trim()) {
    missing.push({
      id: 'req-ot',
      label: '1. Orden de Trabajo (OT)',
      sectionTitle: '1. Datos Generales',
      tab: 'generales',
      targetId: 'field-ot'
    });
  }
  if (!r.fecha?.trim()) {
    missing.push({
      id: 'req-fecha',
      label: '1. Fecha de evaluación',
      sectionTitle: '1. Datos Generales',
      tab: 'generales',
      targetId: 'field-fecha'
    });
  }

  // 2. Datos del Componente
  if (!r.descripcion?.trim()) {
    missing.push({
      id: 'req-descripcion',
      label: '2. Descripción del componente',
      sectionTitle: '2. Datos del Componente',
      tab: 'generales',
      targetId: 'field-descripcion'
    });
  }
  if (!r.modelo?.trim()) {
    missing.push({
      id: 'req-modelo',
      label: '2. Modelo del componente',
      sectionTitle: '2. Datos del Componente',
      tab: 'generales',
      targetId: 'field-modelo'
    });
  }
  if (!r.marca?.trim()) {
    missing.push({
      id: 'req-marca',
      label: '2. Marca del componente',
      sectionTitle: '2. Datos del Componente',
      tab: 'generales',
      targetId: 'field-marca'
    });
  }
  if (!r.aplicacion?.trim()) {
    missing.push({
      id: 'req-aplicacion',
      label: '2. Aplicación del componente',
      sectionTitle: '2. Datos del Componente',
      tab: 'generales',
      targetId: 'field-aplicacion'
    });
  }
  if (!r.tipoCilindro) {
    missing.push({
      id: 'req-tipoCilindro',
      label: '2. Tipo de cilindro clasificado',
      sectionTitle: '2. Datos del Componente',
      tab: 'generales',
      targetId: 'field-tipoCilindro'
    });
  }

  // 3. Datos de la Máquina
  if (!r.maquinaDescripcion?.trim()) {
    missing.push({
      id: 'req-maquinaDescripcion',
      label: '3. Descripción de la máquina',
      sectionTitle: '3. Datos de la Máquina',
      tab: 'generales',
      targetId: 'field-maquinaDescripcion'
    });
  }
  if (!r.maquinaModelo?.trim()) {
    missing.push({
      id: 'req-maquinaModelo',
      label: '3. Modelo de la máquina',
      sectionTitle: '3. Datos de la Máquina',
      tab: 'generales',
      targetId: 'field-maquinaModelo'
    });
  }
  if (!r.maquinaMarca?.trim()) {
    missing.push({
      id: 'req-maquinaMarca',
      label: '3. Marca de la máquina',
      sectionTitle: '3. Datos de la Máquina',
      tab: 'generales',
      targetId: 'field-maquinaMarca'
    });
  }

  // 4. Recepción: Fotografía obligatoria (Decisión D-HPI-028) - Ubicada en pestaña 'componentes'
  if (!r.recepcionFoto?.dataUrl) {
    missing.push({
      id: 'req-recepcionFoto',
      label: '4. Recepción: Fotografía obligatoria del cilindro al ingresar',
      sectionTitle: '4. Recepción del Cilindro',
      tab: 'componentes',
      targetId: 'section-recepcion-foto'
    });
  }

  // 5. Componentes evaluados dinámicos
  const comps = r.componentesEvaluados || [];
  if (comps.length === 0) {
    missing.push({
      id: 'req-componentes-vacio',
      label: '5. Componentes: Debe registrar al menos un componente evaluado',
      sectionTitle: '5. Componentes Evaluados',
      tab: 'componentes',
      targetId: 'section-catalogo-componentes'
    });
  } else {
    comps.forEach((c, idx) => {
      const nombreVisible = c.posicion ? `${c.tipo} (${c.posicion})` : c.tipo;
      if (c.fotos.length < 2) {
        missing.push({
          id: `req-comp-fotos-min-${c.id}`,
          label: `${nombreVisible} (#${idx + 1}): mínimo 2 fotografías (de 2 a 6 permitidas)`,
          sectionTitle: `5.${idx + 1} ${nombreVisible}`,
          tab: 'componentes',
          targetId: `comp-box-${c.id}`,
          compIndex: idx,
          compId: c.id
        });
      } else if (c.fotos.length > 6) {
        missing.push({
          id: `req-comp-fotos-max-${c.id}`,
          label: `${nombreVisible} (#${idx + 1}): máximo 6 fotografías permitidas`,
          sectionTitle: `5.${idx + 1} ${nombreVisible}`,
          tab: 'componentes',
          targetId: `comp-box-${c.id}`,
          compIndex: idx,
          compId: c.id
        });
      }
      if (!c.comentario?.trim()) {
        missing.push({
          id: `req-comp-comentario-${c.id}`,
          label: `${nombreVisible} (#${idx + 1}): comentario u observación técnica`,
          sectionTitle: `5.${idx + 1} ${nombreVisible}`,
          tab: 'componentes',
          targetId: `comp-comentario-${c.id}`,
          compIndex: idx,
          compId: c.id
        });
      }
      if (!c.recomendacion?.trim()) {
        missing.push({
          id: `req-comp-recomendacion-${c.id}`,
          label: `${nombreVisible} (#${idx + 1}): recomendación técnica`,
          sectionTitle: `5.${idx + 1} ${nombreVisible}`,
          tab: 'componentes',
          targetId: `comp-recomendacion-${c.id}`,
          compIndex: idx,
          compId: c.id
        });
      }
    });
  }

  // 7. Repuestos
  if (!r.repuestos || !r.repuestos.some(s => s.descripcion?.trim())) {
    missing.push({
      id: 'req-repuestos',
      label: '7. Listado de repuestos: Al menos 1 repuesto con descripción (campos: Ítem, Descripción, N/P, Cant.)',
      sectionTitle: '7. Repuestos Requeridos',
      tab: 'repuestos',
      targetId: 'section-repuestos-requeridos'
    });
  }

  // 8. Maquinados y recuperaciones
  if (!r.trabajos || !r.trabajos.some(t => t?.trim())) {
    missing.push({
      id: 'req-trabajos',
      label: '8. Maquinados y recuperaciones (al menos 1 trabajo)',
      sectionTitle: '8. Maquinados y Recuperaciones',
      tab: 'repuestos',
      targetId: 'section-trabajos-taller'
    });
  }

  // 9. Conclusiones
  if (!r.conclusiones || !r.conclusiones.some(c => c?.trim())) {
    missing.push({
      id: 'req-conclusiones',
      label: '9. Conclusiones (al menos 1 conclusión técnica)',
      sectionTitle: '9. Conclusiones Técnicas',
      tab: 'repuestos',
      targetId: 'section-conclusiones-tecnicas'
    });
  }

  return missing;
}

export function getMissingRequirements(r: Evaluation): string[] {
  return getDetailedMissingRequirements(r).map(item => item.label);
}

/**
 * Con la arquitectura de ID Universal (EV-XXXX), cada evaluación es una entidad soberana.
 * Múltiples evaluaciones pueden compartir legítimamente la misma OT si el cliente trajo más de un cilindro.
 */
export function findDuplicateEvaluation(
  _records: Evaluation[],
  _current: Evaluation
): Evaluation | undefined {
  // Retorna undefined: la unicidad está garantizada por el EV-XXXX único de la evaluación
  return undefined;
}
