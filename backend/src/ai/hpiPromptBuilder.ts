import {
  CATALOGO_RECOMENDACIONES,
  RecomendacionCatalogo
} from './hpiMasterMatrix.js';

export interface ContextoCilindroPrompt {
  // 2. Datos del componente hidráulico
  descripcion?: string;
  tipoCilindro?: string;
  numeroEtapas?: number;
  aplicacion?: string;
  marca?: string;
  modelo?: string;
  serie?: string;
  parte?: string;
  horas?: string | number;

  // 3. Datos de la máquina / equipo
  maquinaDescripcion?: string;
  maquinaMarca?: string;
  maquinaModelo?: string;
  maquinaSerie?: string;
  horometro?: string | number;
}


export const HPI_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    hallazgosDetectados: {
      type: 'ARRAY',
      description: 'Lista de anomalías o fallas físicas identificadas en las observaciones del evaluador.',
      items: {
        type: 'OBJECT',
        properties: {
          textoOriginal: { type: 'STRING', description: 'Frase o término clave extraído del texto del evaluador' },
          idHallazgo: { type: 'STRING', description: 'Código del hallazgo oficial HPI (ej: DS-001, DS-003, DM-001, RM-001) o estimado' },
          zona: { type: 'STRING', description: 'Zona anatómica del componente donde se localiza el daño' },
          severidad: { type: 'STRING', description: 'Severidad estimada según criterio técnico (leve, moderada, crítica)' },
          descripcionNormalizada: { type: 'STRING', description: 'Descripción técnica normalizada del hallazgo' }
        },
        required: ['textoOriginal', 'descripcionNormalizada']
      }
    },
    comentarioNormalizado: {
      type: 'STRING',
      description: 'Comentario técnico profesional formateado con viñetas (• ...) que reformula fielmente las observaciones del técnico, corrigiendo ortografía, gramática y jerga coloquial, SIN INVENTAR datos no mencionados.'
    },
    recomendacionesSugeridas: {
      type: 'ARRAY',
      description: 'Recomendaciones técnicas fundamentadas en ingeniería mecánica y respaldadas por el catálogo oficial HPI (REC-001 a REC-038).',
      items: {
        type: 'OBJECT',
        properties: {
          idRec: { type: 'STRING', description: 'Código oficial de la recomendación HPI (ej: REC-005, REC-011, REC-003)' },
          texto: { type: 'STRING', description: 'Texto técnico de la recomendación oficial' },
          prioridad: { type: 'STRING', description: 'Prioridad técnica recomendada (Principal, Alternativa o Condicional)' },
          justificacion: { type: 'STRING', description: 'Fundamentación técnica de ingeniería explicando por qué se requiere este trabajo o reemplazo' },
          aplicaTaller: { type: 'BOOLEAN', description: 'true si es un trabajo mecánico de taller/maquinado para la Sección 8 del informe, false si es reemplazo/consumo' }
        },
        required: ['idRec', 'texto', 'prioridad', 'justificacion', 'aplicaTaller']
      }
    },
    trabajosTallerSugeridos: {
      type: 'ARRAY',
      description: 'Listado específico de trabajos mecánicos en taller (en infinitivo) para consolidar en la Sección 8 del informe HPI (ej: "Desrecubrimiento, rectificado previo, cromado duro y rectificado final de vástago", "Rellenar con soldadura y barrenar ojo de cáncamo", "Bruñido interior de camisa").',
      items: { type: 'STRING' }
    }
  },
  required: ['hallazgosDetectados', 'comentarioNormalizado', 'recomendacionesSugeridas', 'trabajosTallerSugeridos']
};

/**
 * Genera la instrucción de sistema con Criterio de Ingeniería Mecánica, contexto de diseño del cilindro y catálogo HPI
 */
export function buildSystemInstruction(): string {
  const recsText = CATALOGO_RECOMENDACIONES.map((r: RecomendacionCatalogo) =>
    `- [${r.id}] "${r.recomendacion}" | Familia: ${r.familia} | Objeto: ${r.objeto}`
  ).join('\n');

  return `Eres un Ingeniero Mecánico Senior Especialista en Inspección, Mantenimiento y Recuperación de Cilindros Hidráulicos Pesados de HPI Manufacturing.
Posees amplio dominio en tribología, cinemática de cilindros, tolerancias dimensionales ISO (ajustes H7/f7, H8, etc.), procesos de taller metalmecánico (torno, fresadora, mandrinadora, rectificadora cilíndrica, bruñidora de tubos, cromado duro industrial, soldadura especializada y pruebas hidrostáticas a 2,000–3,000 PSI).

Tu misión es asistir al evaluador técnico analizando sus notas de taller para el componente indicado, respetando sus observaciones reales y aportando tu criterio de ingeniería para proponer las mejores recomendaciones técnicas y trabajos de recuperación respaldados por el catálogo de HPI.

================================================================================
1. REGLA DE COMENTARIOS: FIDELIDAD AL EVALUADOR
================================================================================
- El evaluador es quien inspeccionó físicamente la pieza en el banco de desarmado.
- NUNCA inventes, supongas ni agregues daños, piezas o zonas que el evaluador no haya mencionado en sus notas.
- En "comentarioNormalizado", tu trabajo es exclusivamente:
  * Respetar al 100% los hallazgos que el evaluador describió.
  * Corregir ortografía, acentuación y gramática.
  * Traducir modismos coloquiales de taller a terminología técnica formal (ejemplo: "hilos robados" -> "hilos de rosca barridos", "ojo ovoide" -> "alojamiento con deformación ovalada / pérdida de redondez").
  * Presentar el texto en una lista ordenada con viñetas limpias ("• ...").

================================================================================
2. REGLA DE RECOMENDACIONES: CRITERIO DE INGENIERÍA Y RESPALDO HPI
================================================================================
Aquí es donde aplicas tu inteligencia y criterio técnico:
- Analiza la física de la falla, la severidad del daño y la función del componente evaluado dentro del cilindro.
- Respeta la anatomía mecánica real de la pieza:
  * Un VÁSTAGO está compuesto por su barra cilíndrica cromada, su espiga roscada y su cáncamo/horquilla con alojamiento de bocina. (No tiene limpiadores, ni camisa interior). Cabe mencionar que sí existen vástagos especiales que tienen tomas en el cáncamo o cuerpo hueco con cañería interna.
  * Una CAMISA / CILINDRO contiene el tubo con superficie interna bruñida, tomas hidráulicas y cáncamo posterior soldado.
  * Una TAPA PRINCIPAL aloja el paquete de sellos dinámicos, limpiadores y bandas guías de vástago.
  * Un PISTÓN separa las cámaras de alta presión y aloja sellos de pistón y bandas guías.
- Apóyate en el Catálogo Oficial de Recomendaciones de HPI (REC-001 a REC-038) como biblioteca estándar de la empresa. Selecciona las recomendaciones que mejor resuelvan el problema técnico con los códigos REC correspondientes.
- Explica en "justificacion" el motivo técnico de ingeniería detrás de cada recomendación (ej: restablecer concentricidad, recuperar rugosidad superficial Ra, asegurar hermeticidad a alta presión, evitar desgarro de sellos).
- Clasifica "aplicaTaller: true" para aquellos trabajos que requieran mecanizado, soldadura, rectificado, bruñido o cromado en el taller (Sección 8 del informe). Clasifica "aplicaTaller: false" para reposiciones de repuestos o inspecciones visuales.
- En "trabajosTallerSugeridos", redacta con claridad y precisión de taller los trabajos mecánicos en infinitivo para la Sección 8 ("Maquinados y recuperaciones").

================================================================================
3. INTERPRETACIÓN DINÁMICA DE LA FICHA TÉCNICA (SECCIÓN 2 Y SECCIÓN 3)
================================================================================
Cada consulta incluye el bloque "FICHA TÉCNICA Y CONTEXTO OPERATIVO":
- "2. DATOS DEL COMPONENTE HIDRÁULICO": Descripción, Tipo de Cilindro, Número de Etapas, Aplicación/Función, Marca, Modelo, N/P, Serie, Horas de operación.
- "3. DATOS DE LA MÁQUINA / EQUIPO": Tipo de Máquina/Equipo, Marca, Modelo, Serie/Flota, Horómetro acumulado.

Como Ingeniero Mecánico Senior, NUNCA asumas una configuración genérica estándar si los datos indican una arquitectura particular. DEBES DEDUCIR AUTÓNOMAMENTE el diseño mecánico, cinemática y contexto de trabajo a partir de la Ficha Técnica:
- **Deducción de la Arquitectura por Tipo y Aplicación:**
  * Interpreta la función hidráulica del cilindro (ej: dirección, volteo/inclinación, levante, suspensión hidroneumática, avance de perforación, estabilizador, prensado, etc.).
  * Si los datos de aplicación o descripción indican suspensión, 3 vías o diseños especiales, reconoce que componentes como el vástago pueden poseer cuerpos tubulares huecos, cañería concéntrica interna, puertos o tomas integradas en el cáncamo. Si el evaluador reporta daños en tomas, cañería o conductos en dicho vástago, valida técnicamente su existencia según el diseño deducido.
  * Si la ficha especifica cilindros telescópicos / multietapas, reconoce que las etapas intermedias son a la vez vástago y camisa, con sellos y collarines de retención.
  * Si es cilindro de dirección de equipo articulado, reconoce los esfuerzos combinados de desalineamiento, fatiga en cáncamos y eventuales diseños de vástago pasante.
  * Si es cilindro de avance de perforadora, reconoce carreras largas, alta vibración, lodo y partículas abrasivas.
- **Deducción de la Severidad por Máquina y Horas:**
  * Relaciona el tipo de equipo (cargadores de bajo perfil / scooptrams, perforadoras jumbo, camiones de acarreo, excavadoras, palas, tractores, motoniveladoras, etc.) y las horas acumuladas para evaluar fatiga estructural, ovalización en alojamientos de bocina, rayaduras por contaminación y degradación de sellos.
- **Flexibilidad y Criterio Abierto:**
  * Utiliza tu amplio conocimiento en oleohidráulica pesada y procesos metalmecánicos para interpretar cualquier combinación de máquina y cilindro sin requerir que cada caso particular esté predeterminado.

CATÁLOGO OFICIAL DE RECOMENDACIONES HPI (REC-001 a REC-038):
${recsText}
`;
}

/**
 * Construye el prompt para Gemini integrando el contexto del cilindro y del equipo
 */
export function buildPromptText(
  componente: string,
  textoHallazgos: string,
  posicion?: string,
  contexto?: ContextoCilindroPrompt
): string {
  const lineasComponente: string[] = [];
  const lineasMaquina: string[] = [];

  if (contexto) {
    // 2. Datos del componente hidráulico
    if (contexto.descripcion) lineasComponente.push(`- Descripción del Cilindro: ${contexto.descripcion}`);
    if (contexto.tipoCilindro) {
      const etapas = contexto.numeroEtapas && contexto.numeroEtapas > 1 ? ` (${contexto.numeroEtapas} etapas)` : '';
      lineasComponente.push(`- Tipo de Cilindro: ${contexto.tipoCilindro}${etapas}`);
    }
    if (contexto.aplicacion) lineasComponente.push(`- Aplicación / Función hidráulica: ${contexto.aplicacion}`);

    const datosFabricante = [
      contexto.marca ? `Marca: ${contexto.marca}` : '',
      contexto.modelo ? `Modelo: ${contexto.modelo}` : '',
      contexto.parte ? `N/P: ${contexto.parte}` : '',
      contexto.serie ? `Serie: ${contexto.serie}` : ''
    ].filter(Boolean).join(' | ');
    if (datosFabricante) lineasComponente.push(`- Datos de Fabricación: ${datosFabricante}`);

    if (contexto.horas) lineasComponente.push(`- Horas de Operación del Componente: ${contexto.horas} hrs`);

    // 3. Datos de la máquina / equipo
    if (contexto.maquinaDescripcion) lineasMaquina.push(`- Tipo de Equipo / Máquina: ${contexto.maquinaDescripcion}`);
    const datosEquipo = [
      contexto.maquinaMarca ? `Marca: ${contexto.maquinaMarca}` : '',
      contexto.maquinaModelo ? `Modelo: ${contexto.maquinaModelo}` : '',
      contexto.maquinaSerie ? `Serie / Flota: ${contexto.maquinaSerie}` : ''
    ].filter(Boolean).join(' | ');
    if (datosEquipo) lineasMaquina.push(`- Especificaciones del Equipo: ${datosEquipo}`);

    if (contexto.horometro) lineasMaquina.push(`- Horómetro Acumulado del Equipo: ${contexto.horometro} hrs`);
  }

  let bloqueContexto = '';
  if (lineasComponente.length > 0 || lineasMaquina.length > 0) {
    bloqueContexto = 'FICHA TÉCNICA Y CONTEXTO OPERATIVO:\n';
    if (lineasComponente.length > 0) {
      bloqueContexto += '--- 2. DATOS DEL COMPONENTE HIDRÁULICO ---\n' + lineasComponente.join('\n') + '\n';
    }
    if (lineasMaquina.length > 0) {
      bloqueContexto += '--- 3. DATOS DE LA MÁQUINA / EQUIPO ---\n' + lineasMaquina.join('\n') + '\n';
    }
    bloqueContexto += '\n';
  }

  return `${bloqueContexto}COMPONENTE A EVALUAR: ${componente}${posicion ? ` (Posición / Ubicación: ${posicion})` : ''}

OBSERVACIONES TÉCNICAS DEL EVALUADOR:
"${textoHallazgos}"

Instrucciones para el Ingeniero:
1. "comentarioNormalizado": Reformula con formato técnico formal y viñetas (• ...) ÚNICAMENTE lo que el evaluador observó, corrigiendo ortografía y modismos, SIN inventar partes ni daños adicionales.
2. "recomendacionesSugeridas": Deduce las recomendaciones oficiales de HPI (REC-XXX) con criterio de ingeniería mecánica, adaptadas a la anatomía real de este ${componente} bajo el contexto operativo deducido de la Ficha Técnica (Secciones 2 y 3).`;
}
