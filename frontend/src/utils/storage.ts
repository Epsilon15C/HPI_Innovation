import { Evaluation, ComponenteEvaluado } from '../types/hpi';
import {
  generarPresetComponentes,
  syncLegacyComponentsMap
} from './hpiRules';
import { createDemoSvgPhoto } from './imageUtils';

const STORAGE_KEY = 'hpi_evaluations_data_v02';

export const initialDemos: Evaluation[] = [
  {
    id: 'demo-eval-001',
    ev: 'EV-0001',
    ot: 'OT-2026-0148',
    cil: 'CIL-0214',
    cliente: 'Cliente Industrial A · Demo',
    fecha: '2026-10-09',
    atencion: 'Ing. Carlos Mendoza',
    referencia: 'REF-MIN-992',
    guia: 'GR-00219',
    descripcion: 'Cilindro hidráulico de levante',
    modelo: 'CH-320',
    marca: 'Komatsu',
    aplicacion: 'Equipo de izaje / levante',
    serie: 'SN-90214',
    parte: 'P-55410',
    horas: '12500',
    tipoCilindro: 'Cilindro hidráulico simple',
    numeroEtapas: 1,
    maquinaDescripcion: 'Cargador frontal',
    maquinaModelo: 'WA470-6',
    maquinaMarca: 'Komatsu',
    maquinaSerie: 'WA-7721',
    horometro: '14320',
    estado: 'Borrador',
    revision: 1,
    recepcionFoto: null,
    componentesEvaluados: generarPresetComponentes('Cilindro hidráulico simple', 1),
    repuestos: [],
    trabajos: [],
    conclusiones: [],
    docx: '',
    pdf: '',
    motivo: '',
    emitidos: []
  },
  {
    id: 'demo-eval-002',
    ev: 'EV-0002',
    ot: 'OT-2026-0149',
    cil: 'CIL-0320',
    cliente: 'Cliente Minero B · Demo',
    fecha: '2026-10-10',
    atencion: 'Sr. Roberto Gómez',
    referencia: 'PO-4500912',
    guia: 'GR-00344',
    descripcion: 'Cilindro telescópico de volteo',
    modelo: 'HM-200-TEL',
    marca: 'Caterpillar',
    aplicacion: 'Tolva de volteo / descarga',
    serie: 'CAT-6721',
    parte: '1U-3320',
    horas: '8900',
    tipoCilindro: 'Cilindro hidráulico telescópico / multietapa',
    numeroEtapas: 2,
    maquinaDescripcion: 'Camión de volteo',
    maquinaModelo: 'CAT 777D',
    maquinaMarca: 'Caterpillar',
    maquinaSerie: 'EX-99120',
    horometro: '9500',
    estado: 'En revisión',
    revision: 1,
    recepcionFoto: {
      id: 'demo-photo-rec-002',
      nombre: 'ingreso_taller_cilindro_telescopico.jpg',
      dataUrl: createDemoSvgPhoto('Recepción de Cilindro', 'Ingreso de cilindro telescópico a taller HPI')
    },
    componentesEvaluados: [
      {
        id: 'comp-tel-1',
        tipo: 'Cilindro / camisa',
        categoria: 'Principales',
        posicion: 'Camisa exterior (Base)',
        cantidad: 1,
        estadoGeneral: 'Conforme con observaciones',
        fotos: [
          { id: 'p1', nombre: 'camisa_vista_int_1.jpg', dataUrl: createDemoSvgPhoto('Camisa Base', 'Inspección interna') },
          { id: 'p2', nombre: 'camisa_vista_int_2.jpg', dataUrl: createDemoSvgPhoto('Camisa Base', 'Detalle bruñido') }
        ],
        hallazgos: [
          {
            id: 'h1',
            idHallazgoCatalogo: 'DS-001',
            zona: 'Superficie interna / longitud bruñida',
            severidad: 'leve',
            extension: 'zona aislada',
            redaccionGenerada: 'La superficie interna presenta leves rayaduras en zona aislada de la longitud bruñida.'
          }
        ],
        recomendaciones: [
          {
            id: 'r1',
            idRecomendacionCatalogo: 'REC-003',
            texto: 'Bruñido interno mínimo para eliminar imperfecciones',
            aprobada: true,
            prioridad: 'Principal'
          }
        ],
        comentario: 'La superficie interna presenta leves rayaduras en zona aislada de la longitud bruñida.',
        recomendacion: 'Bruñido interno mínimo para eliminar imperfecciones.'
      },
      {
        id: 'comp-tel-2',
        tipo: 'Cuerpo intermedio',
        categoria: 'Intermedios',
        posicion: 'Etapa 1',
        cantidad: 1,
        estadoGeneral: 'Conforme con observaciones',
        fotos: [
          { id: 'p3', nombre: 'cuerpo_int_etapa1_1.jpg', dataUrl: createDemoSvgPhoto('Cuerpo Intermedio 1', 'Superficie cromada') },
          { id: 'p4', nombre: 'cuerpo_int_etapa1_2.jpg', dataUrl: createDemoSvgPhoto('Cuerpo Intermedio 1', 'Alojamiento de sellos') }
        ],
        hallazgos: [
          {
            id: 'h2',
            idHallazgoCatalogo: 'DS-002',
            zona: 'Superficie cromada',
            severidad: 'moderada',
            extension: 'zona de carrera de trabajo',
            redaccionGenerada: 'La superficie cromada presenta moderadas rayaduras en zona de carrera de trabajo.'
          }
        ],
        recomendaciones: [
          {
            id: 'r2',
            idRecomendacionCatalogo: 'REC-005',
            texto: 'Solicitar cromado',
            aprobada: true,
            prioridad: 'Principal'
          }
        ],
        comentario: 'La superficie cromada del cuerpo intermedio presenta moderadas rayaduras en zona de carrera de trabajo.',
        recomendacion: 'Solicitar cromado duro y rectificado a medida original.'
      },
      {
        id: 'comp-tel-3',
        tipo: 'Vástago',
        categoria: 'Principales',
        posicion: 'Etapa final (2)',
        cantidad: 1,
        estadoGeneral: 'Conforme con observaciones',
        fotos: [
          { id: 'p5', nombre: 'vastago_etapa2_1.jpg', dataUrl: createDemoSvgPhoto('Vástago Etapa Final', 'Longitud cromada') },
          { id: 'p6', nombre: 'vastago_etapa2_2.jpg', dataUrl: createDemoSvgPhoto('Vástago Etapa Final', 'Ojo / Cáncamo') }
        ],
        hallazgos: [],
        recomendaciones: [],
        comentario: 'Vástago central sin fisuras ni pandeo evidente. Rayas menores superficiales.',
        recomendacion: 'Pulido de acabado superficial.'
      },
      {
        id: 'comp-tel-4',
        tipo: 'Tapa principal',
        categoria: 'Principales',
        posicion: 'Tapa exterior',
        cantidad: 1,
        estadoGeneral: 'Conforme',
        fotos: [
          { id: 'p7', nombre: 'tapa_ext_1.jpg', dataUrl: createDemoSvgPhoto('Tapa Principal', 'Alojamiento sellos') },
          { id: 'p8', nombre: 'tapa_ext_2.jpg', dataUrl: createDemoSvgPhoto('Tapa Principal', 'Roscas') }
        ],
        hallazgos: [],
        recomendaciones: [],
        comentario: 'Roscas y alojamientos en buen estado dimensional.',
        recomendacion: 'Limpieza técnica y reemplazo de o-rings.'
      },
      {
        id: 'comp-tel-5',
        tipo: 'Sellos y repuestos',
        categoria: 'Principales',
        posicion: 'Sellos, pernos y repuestos multietapa',
        cantidad: 1,
        estadoGeneral: 'No conforme',
        fotos: [
          { id: 'p9', nombre: 'sellos_desgaste_1.jpg', dataUrl: createDemoSvgPhoto('Kit Sellos', 'Empaquetaduras usadas') },
          { id: 'p10', nombre: 'sellos_desgaste_2.jpg', dataUrl: createDemoSvgPhoto('Kit Sellos', 'Wipers y guías') }
        ],
        hallazgos: [],
        recomendaciones: [],
        comentario: 'Sellos y limpiadores con desgaste severo y pérdida de elasticidad.',
        recomendacion: 'Reemplazar kit de sellos multietapa completo.'
      }
    ],
    repuestos: [
      { item: 1, descripcion: 'Kit de sellos telescópico 2 etapas completo', np: 'SK-CAT-777-TEL', cantidad: '1 jgo' },
      { item: 2, descripcion: 'Banda guía para cuerpo intermedio', np: 'BG-TEL-180', cantidad: '2 und' }
    ],
    trabajos: [
      'Bruñido interno mínimo para eliminar imperfecciones de camisa base',
      'Solicitar cromado duro y rectificado para cuerpo intermedio Etapa 1',
      'Pulido de acabado superficial en vástago final'
    ],
    conclusiones: [
      'Cilindro telescópico apto para recuperación integral en taller HPI.',
      'Requiere cromado de cuerpo intermedio y reemplazo total de empaquetaduras multietapa.',
      'Efectuar prueba hidráulica funcional de extensión y repliegue previo al despacho.'
    ],
    docx: 'HPI_EV0002_R01_trabajo.docx',
    pdf: 'HPI_EV0002_R01_trabajo.pdf',
    motivo: '',
    emitidos: []
  }
];

function migrateEvaluation(item: any): Evaluation {
  const tipoCilindro = item.tipoCilindro ?? 'Cilindro hidráulico simple';
  const numeroEtapas = item.numeroEtapas ?? 1;

  let comps: ComponenteEvaluado[] = [];
  if (Array.isArray(item.componentesEvaluados) && item.componentesEvaluados.length > 0) {
    comps = item.componentesEvaluados.map((c: any) => {
      // Migrar Kit de sellos por defecto a la sección oficial "Sellos y repuestos" (Principales)
      if (c.tipo === 'Kit de sellos' && (c.posicion === 'Conjunto de sellado' || !c.posicion)) {
        return {
          ...c,
          tipo: 'Sellos y repuestos',
          categoria: 'Principales',
          posicion: c.posicion === 'Conjunto de sellado' ? 'Sellos, pernos y repuestos' : c.posicion
        };
      }
      if (c.tipo === 'Sellos y repuestos' && c.categoria !== 'Principales') {
        return {
          ...c,
          categoria: 'Principales'
        };
      }
      return c;
    });
  } else if (item.componentes && typeof item.componentes === 'object') {
    // Migrar del formato antiguo Record<ComponentName, ComponentInfo>
    comps = Object.entries(item.componentes).map(([name, info]: [string, any]) => ({
      id: 'migrated-' + name.toLowerCase().replace(/\s+/g, '-'),
      tipo: name === 'Cilindro' ? 'Cilindro / camisa' : name === 'Pistón' ? 'Pistón / émbolo' : name,
      categoria: 'Principales',
      posicion: '',
      cantidad: 1,
      estadoGeneral: 'Conforme con observaciones' as any,
      fotos: info.fotos || [],
      hallazgos: [],
      recomendaciones: [],
      comentario: info.comentario || '',
      recomendacion: info.recomendacion || '',
      mediciones: {}
    }));
  }

  if (comps.length === 0) {
    comps = generarPresetComponentes(tipoCilindro, numeroEtapas);
  }

  return {
    ...item,
    tipoCilindro,
    numeroEtapas,
    componentesEvaluados: comps,
    componentes: syncLegacyComponentsMap(comps)
  };
}

export function loadEvaluations(): Evaluation[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      // Intentar migrar desde la clave anterior v01 si existe
      const oldRaw = localStorage.getItem('hpi_evaluations_data_v01');
      if (oldRaw) {
        const oldParsed = JSON.parse(oldRaw);
        if (Array.isArray(oldParsed) && oldParsed.length > 0) {
          const migrated = oldParsed.map(migrateEvaluation);
          saveEvaluations(migrated);
          return migrated;
        }
      }
      return initialDemos;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.map(migrateEvaluation);
    }
  } catch (err) {
    console.warn('No se pudo leer de localStorage, usando datos de demostración.', err);
  }
  return initialDemos;
}

export function saveEvaluations(data: Evaluation[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data.map(({componentes,...report})=>report)));
  } catch (err) {
    console.error('Error al guardar evaluaciones en localStorage:', err);
  }
}
