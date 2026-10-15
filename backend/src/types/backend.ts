export type Status = 'Borrador' | 'En revisión' | 'Aprobada' | 'Emitida';

export type ComponentName =
  | 'Cilindro'
  | 'Vástago'
  | 'Tapa principal'
  | 'Pistón'
  | 'Sellos y repuestos';

export interface PhotoItem {
  id: string;
  nombre: string;
  dataUrl: string;
}

export interface Spare {
  item: number;
  descripcion: string;
  np: string;
  cantidad: string;
}

export interface ComponentInfo {
  fotos: PhotoItem[];
  comentario: string;
  recomendacion: string;
}

export interface EvaluationPayload {
  ot: string;
  cil: string;
  cliente: string;
  fecha: string;
  atencion?: string;
  referencia?: string;
  guia?: string;
  descripcion?: string;
  modelo?: string;
  marca?: string;
  aplicacion?: string;
  serie?: string;
  parte?: string;
  horas?: string;
  maquinaDescripcion?: string;
  maquinaModelo?: string;
  maquinaMarca?: string;
  maquinaSerie?: string;
  horometro?: string;
  tipoCilindro?: string;
  numeroEtapas?: number;
  recepcionFoto?: PhotoItem | null;
  componentesEvaluados?: any[];
  componentes?: Record<string, ComponentInfo>;
  repuestos?: Spare[];
  trabajos?: string[];
  conclusiones?: string[];
  dimensiones?: Record<string, Record<string, string>>;
  docx?: string;
  pdf?: string;
  motivo?: string;
  emitidos?: string[];
}

export interface EvaluationRow {
  id: string;
  ev_number: string;
  ot_number: string;
  cil_raw: string;
  cil_normalized: string;
  status: Status;
  current_revision: number;
  created_at: Date;
  updated_at: Date;
}
