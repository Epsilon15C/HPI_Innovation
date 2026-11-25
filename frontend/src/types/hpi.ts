export type Status = 'Borrador' | 'En revisión' | 'Aprobada' | 'Emitida';
export type EvaluationUpdate = Partial<Evaluation> | ((latest: Evaluation) => Partial<Evaluation>);

export type TipoCilindro =
  | 'Cilindro hidráulico simple'
  | 'Cilindro hidráulico telescópico / multietapa'
  | 'Cilindro neumático'
  | 'Cilindro especial'
  | (string & {});

export type CategoriaComponente =
  'Principales' | 'Intermedios' | 'Mecánicos' | 'Conexiones' | 'Sellado' | 'Otros';

export type EstadoComponente =
  'Conforme' | 'Conforme con observaciones' | 'No conforme' | 'Fuera de servicio' | 'No evaluable';

export interface PhotoItem {
  id: string;
  nombre: string;
  dataUrl: string; // URL autenticada (/api/.../media/<assetId>) o Data URL temporal
  assetId?: string;
  sha256?: string;
  mimeType?: string;
  size?: number;
  rotation?: 0 | 90 | 180 | 270;
  orientationMode?: 'auto' | 'manual';
  naturalWidth?: number;
  naturalHeight?: number;
}

export interface EvaluatedPhotoItem extends PhotoItem {
  componenteSugerido?: string;
  zonaDetectada?: string;
  hallazgosDetectados?: string[];
  descripcionVisual?: string;
  esCaratulaRecepcion?: boolean;
  confianza?: 'alta' | 'media' | 'baja';
  asignadoAComponenteId?: string | null;
  esEvidenciaDeHallazgo?: boolean;
}

export interface Spare {
  item: number;
  descripcion: string;
  np: string;
  cantidad: string;
}

export interface HallazgoRegistrado {
  id: string;
  idHallazgoCatalogo: string; // Ej: 'DS-001'
  zona: string;
  severidad: string;
  extension: string;
  medicion?: string;
  observacion?: string;
  redaccionGenerada: string;
}

export interface RecomendacionRegistrada {
  id: string;
  idRecomendacionCatalogo: string; // Ej: 'REC-003'
  texto: string;
  aprobada: boolean;
  prioridad: 'Principal' | 'Alternativa';
  condicion?: string;
}

export interface ComponenteEvaluado {
  id: string; // UUID
  tipo: string; // Ej: 'Cilindro / camisa', 'Cuerpo intermedio', 'Vástago', etc.
  categoria: CategoriaComponente;
  posicion?: string; // Ej: 'Etapa 1', 'Etapa 2', '#1', 'Posterior', etc.
  fotos: PhotoItem[]; // Mínimo 2 para revisión; paginación automática sin máximo de seis.
  hallazgos?: HallazgoRegistrado[];
  recomendaciones?: RecomendacionRegistrada[];
  comentario: string; // Texto redactado editable
  recomendacion: string; // Texto redactado editable
  numeroParte?: string;
  material?: string;
  cantidad?: number;
  estadoGeneral?: EstadoComponente;
  workAssessment?: import('../../../shared/cylinder-viewer').WorkAssessment;
  workAssessments?: import('../../../shared/cylinder-viewer').WorkAssessment[];
  workAssessmentSource?: import('../../../shared/cylinder-viewer').WorkAssessmentSource;
  workAssessmentIndependent?: boolean;
  mediciones?: Record<string, string>;
  aiSuggestions?: {
    id: string;
    target: 'comentario' | 'recomendacion';
    text: string;
    model?: string;
    sourceRefs?: string[];
  }[];
  appliedAiSuggestions?: {
    id: string;
    target: 'comentario' | 'recomendacion';
    text: string;
    model?: string;
    sourceRefs?: string[];
    appliedAt: string;
    citation?: Record<string, unknown>;
    beforeText?: string;
    afterText?: string;
  }[];
  checklistTaller?: import('../../../shared/workshop-checklist').WorkshopEvaluationState;
}

// Mantener para compatibilidad
export type ComponentName = string;

export interface ComponentInfo {
  fotos: PhotoItem[];
  comentario: string;
  recomendacion: string;
}

export interface Evaluation {
  sourceId?: string;
  originLink?: {
    policy: 'exact-photo-origin-v1';
    baseRevision: number;
    baseSha256: string;
    previewSha256: string;
    sourceId: string;
    sourceSha256: string;
    linkedAt: string;
    receipts: {
      photoId: string;
      photoSha256: string;
      page: number | null;
      type: 'evidence' | 'local_asset_manifest';
      evidenceId?: string;
      manifestSha256?: string;
      assetName?: string;
    }[];
  };
  appliedReportSuggestions?: {
    id: string;
    target: 'conclusiones' | 'trabajos';
    componentId: string;
    texts: string[];
    model: string;
    sourceRefs: string[];
    citation: { proposalId: string; contextId: string; indices: number[]; referenceIds: string[] };
    beforeHash: string;
    afterHash: string;
    appliedAt: string;
  }[];
  workClassificationRunId?: string;
  assemblyView?: import('../../../shared/cylinder-viewer').AssemblyView;
  documentCode?: string;
  savedEditingStatus?: 'borrador' | 'finalizado';
  savedRevision?: number;
  savedAt?: string;
  id: string;
  ev?: string;
  ot: string;
  workOrderId?: string;
  workOrderOrigin?: 'informes_historicos' | 'prueba_local' | 'manual_local';
  customerId?: string;
  customerSnapshot?: Omit<import('../../../shared/customer').CustomerData, 'contacts'>;
  contactSnapshot?: import('../../../shared/customer').Contact;
  workOrderBulletins?: import('../../../shared/customer').Bulletin[];
  numeroCotizacion?: string;
  cil?: string;
  cliente: string;
  fecha: string;
  atencion: string;
  referencia: string;
  guia: string;
  descripcion: string;
  modelo: string;
  marca: string;
  aplicacion: string;
  serie: string;
  parte: string;
  horas: string;

  // Clasificación del Componente Principal (Punto 5 CONTEXTO 1.md)
  tipoCilindro: TipoCilindro;
  numeroEtapas: number;

  maquinaDescripcion: string;
  maquinaModelo: string;
  maquinaMarca: string;
  maquinaSerie: string;
  maquinaReferencia?: string;
  horometro: string;
  estado: Status;
  revision: number;
  recepcionFoto: PhotoItem | null;
  recepcionComentario?: string;
  sourceDocument?: { id: string; sha256: string; filename: string };

  // Modelo dinámico puro (Punto 8, 9 y 31 CONTEXTO 1.md)
  componentesEvaluados: ComponenteEvaluado[];

  // Bandeja de fotografías de la orden clasificadas por IA
  galeriaFotos?: EvaluatedPhotoItem[];

  // Propiedad legacy opcional para retrocompatibilidad
  componentes?: Record<string, ComponentInfo>;

  repuestos: Spare[];
  trabajos: string[];
  conclusiones: string[];
  dimensiones?: Record<string, Record<string, string>>;
  dimensionUnits?: Record<string, Record<string, string>>;
  // Main's optional representation is retained; importing it must preserve units and stages explicitly.
  componentesDimensionales?: ComponenteDimensional[];
  docx: string;
  pdf: string;
  docxBaseGenerado?: string;
  docxBaseFecha?: string;
  cadModel?: CadModelInfo;
  motivo: string;
  emitidos: string[];
  // UI review of current page content; does not grant technical approval.
  pageReviews?: Record<string, { checked: boolean; fingerprint: string; notApplicable?: boolean }>;
}

export interface CadModelInfo {
  id?: string;
  assetId?: string;
  filename: string;
  sha256?: string;
  size?: number;
  mimeType?: string;
  dataUrl?: string;
  fileUrl?: string;
  uploadedAt?: string;
  designer?: string;
  drawingCode?: string;
  software?: string;
  notes?: string;
}

export interface PhotoDetailProps {
  detailKey: string;
  photo: PhotoItem;
  initialRecipe?: import('../../../shared/photo-inspection').PhotoRecipe;
  onRemember?: (recipe: import('../../../shared/photo-inspection').PhotoRecipe) => void;
  onClose: () => void;
}

export type PageId =
  'inicio' | 'evaluaciones' | 'formulario' | 'documentos' | 'revision' | 'maestros' | 'rag';

export type FormTab =
  'generales' | 'componentes' | 'dimensiones' | 'repuestos' | 'documentos' | 'cad';
export type PlantillaDimensional = 'camisa' | 'vastago' | 'cuerpo_intermedio' | 'tapa' | 'piston';
export interface ComponenteDimensional {
  id: string;
  nombre: string;
  plantilla: PlantillaDimensional;
  medidas: Record<string, string>;
}
export interface MissingRequirementItem {
  id: string;
  label: string;
  sectionTitle: string;
  tab: FormTab;
  targetId?: string;
  compIndex?: number;
  compId?: string;
}
export type EvaluationStepId = 'datos' | 'componentes' | 'repuestos' | 'documentos' | 'emision';
export interface EvaluationStepInfo {
  id: EvaluationStepId;
  stepTag: string;
  title: string;
  label: string;
  shortLabel: string;
  description: string;
  status: 'completed' | 'current' | 'warning' | 'locked' | 'pending';
  page: PageId;
  tab?: FormTab;
  missingCount?: number;
}
