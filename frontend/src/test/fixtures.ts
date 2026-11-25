import type { ComponenteEvaluado, Evaluation, PhotoItem } from '../types/hpi';

export const TINY_PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

export function makePhoto(overrides: Partial<PhotoItem> = {}): PhotoItem {
  return {
    id: overrides.id ?? 'photo-1',
    nombre: overrides.nombre ?? 'cap1.png',
    dataUrl: overrides.dataUrl ?? TINY_PNG_DATA_URL,
    rotation: overrides.rotation ?? 0,
    orientationMode: overrides.orientationMode ?? 'manual',
    naturalWidth: overrides.naturalWidth ?? 800,
    naturalHeight: overrides.naturalHeight ?? 600,
  };
}

export function makeComponent(overrides: Partial<ComponenteEvaluado> = {}): ComponenteEvaluado {
  return {
    id: overrides.id ?? 'comp-1',
    tipo: overrides.tipo ?? 'Cilindro / camisa',
    categoria: overrides.categoria ?? 'Principales',
    posicion: overrides.posicion,
    fotos: overrides.fotos ?? [makePhoto()],
    comentario: overrides.comentario ?? 'Superficie bruñida presenta rayaduras leves.',
    recomendacion: overrides.recomendacion ?? 'Realizar bruñido mínimo en diámetro interior.',
    workAssessment: overrides.workAssessment ?? 'minor',
  };
}

export function makeEvaluation(overrides: Partial<Evaluation> = {}): Evaluation {
  return {
    id: overrides.id ?? 'eval-test-1',
    documentCode: overrides.documentCode ?? 'INF-000011',
    savedRevision: overrides.savedRevision ?? 1,
    savedAt: overrides.savedAt ?? '2026-11-23T17:31:50.000Z',
    savedEditingStatus: overrides.savedEditingStatus ?? 'borrador',
    ot: overrides.ot ?? '2050',
    cil: overrides.cil ?? 'CIL-01',
    cliente: overrides.cliente ?? 'FERREYROS',
    fecha: overrides.fecha ?? '2026-11-23',
    atencion: overrides.atencion ?? 'Ing. Demo',
    referencia: overrides.referencia ?? '',
    guia: overrides.guia ?? '',
    descripcion: overrides.descripcion ?? 'Cilindro hidráulico de levante',
    modelo: overrides.modelo ?? 'LH CAT D8T',
    marca: overrides.marca ?? 'CATERPILLAR',
    aplicacion: overrides.aplicacion ?? 'Tractor de orugas',
    serie: overrides.serie ?? '',
    parte: overrides.parte ?? '',
    horas: overrides.horas ?? '',
    tipoCilindro: overrides.tipoCilindro ?? 'Cilindro hidráulico simple',
    numeroEtapas: overrides.numeroEtapas ?? 1,
    maquinaDescripcion: overrides.maquinaDescripcion ?? '',
    maquinaModelo: overrides.maquinaModelo ?? '',
    maquinaMarca: overrides.maquinaMarca ?? '',
    maquinaSerie: overrides.maquinaSerie ?? '',
    horometro: overrides.horometro ?? '',
    estado: overrides.estado ?? 'Borrador',
    revision: overrides.revision ?? 1,
    recepcionFoto: overrides.recepcionFoto ?? null,
    componentesEvaluados: overrides.componentesEvaluados ?? [makeComponent()],
    repuestos: overrides.repuestos ?? [],
    trabajos: overrides.trabajos ?? [],
    conclusiones: overrides.conclusiones ?? ['Se requiere mantenimiento integral del cilindro.'],
    docx: overrides.docx ?? '',
    pdf: overrides.pdf ?? '',
    motivo: overrides.motivo ?? '',
    emitidos: overrides.emitidos ?? [],
    ...overrides,
  };
}
