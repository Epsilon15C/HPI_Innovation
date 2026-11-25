export type CylinderPiece = 'camisa' | 'vastago' | 'tapa' | 'piston';
export type ProfilePoint = { axial: number; radius: number };
export type CylinderZone = {
  id: string;
  label: string;
  refs: string[];
  from: number;
  to: number;
  surface: 'inner' | 'outer' | 'end';
};
export type PieceDefinition = {
  name: string;
  dimensionPiece: string;
  diagram: string;
  color: string;
  profile: ProfilePoint[];
  zones: CylinderZone[];
  exploded: [number, number, number];
};
const profile = (points: number[][]): ProfilePoint[] =>
  points.map(([axial, radius]) => ({ axial, radius }));
export const cylinderPieces: Record<CylinderPiece, PieceDefinition> = {
  camisa: {
    name: 'Camisa',
    dimensionPiece: 'Camisa',
    diagram: 'camisa',
    color: '#407d89',
    exploded: [-1, -2.2, 0],
    profile: profile([
      [-3.1, 1.02],
      [2.3, 1.02],
      [2.3, 0.85],
      [-3.1, 0.85],
      [-3.1, 1.02],
    ]),
    zones: [
      {
        id: 'interior',
        label: 'Superficie interior / bruñido',
        refs: ['A1', 'A2', 'A3', 'A4', 'B'],
        from: 0.1,
        to: 0.85,
        surface: 'inner',
      },
      {
        id: 'exterior',
        label: 'Superficie exterior',
        refs: ['C', 'D', 'E'],
        from: 0.1,
        to: 0.85,
        surface: 'outer',
      },
      {
        id: 'boca',
        label: 'Boca y extremo de la camisa',
        refs: ['B'],
        from: 0.85,
        to: 1,
        surface: 'end',
      },
    ],
  },
  vastago: {
    name: 'Vástago',
    dimensionPiece: 'Vástago',
    diagram: 'vastago',
    color: '#a4b6c5',
    exploded: [0.6, 2.1, 0],
    profile: profile([
      [-2.6, 0.25],
      [-2.05, 0.25],
      [-2.05, 0.33],
      [5.8, 0.33],
      [5.8, 0],
      [-2.6, 0],
      [-2.6, 0.25],
    ]),
    zones: [
      {
        id: 'cromado',
        label: 'Superficie cromada',
        refs: ['A1', 'A2', 'A3', 'A4'],
        from: 0.13,
        to: 0.95,
        surface: 'outer',
      },
      {
        id: 'rosca',
        label: 'Extremo de unión / rosca referencial',
        refs: ['B1', 'B2', 'C'],
        from: 0,
        to: 0.13,
        surface: 'end',
      },
    ],
  },
  tapa: {
    name: 'Tapa principal',
    dimensionPiece: 'Tapa principal',
    diagram: 'tapa',
    color: '#637b8b',
    exploded: [3.1, -0.5, 0],
    profile: profile([
      [2.3, 1.16],
      [2.5, 1.16],
      [2.5, 0.98],
      [3.05, 0.98],
      [3.05, 0.36],
      [2.75, 0.36],
      [2.75, 0.42],
      [2.55, 0.42],
      [2.55, 0.36],
      [2.3, 0.36],
      [2.3, 1.16],
    ]),
    zones: [
      {
        id: 'exterior',
        label: 'Cuerpo y brida exterior',
        refs: ['A', 'C', 'D'],
        from: 0,
        to: 1,
        surface: 'outer',
      },
      {
        id: 'sellos',
        label: 'Alojamiento interior de sellos',
        refs: ['B'],
        from: 0.2,
        to: 0.8,
        surface: 'inner',
      },
    ],
  },
  piston: {
    name: 'Pistón',
    dimensionPiece: 'Pistón',
    diagram: 'piston',
    color: '#bd9258',
    exploded: [-3.2, 1.2, 0],
    profile: profile([
      [-2.6, 0.83],
      [-2.44, 0.83],
      [-2.44, 0.75],
      [-2.28, 0.75],
      [-2.28, 0.83],
      [-1.94, 0.83],
      [-1.94, 0.75],
      [-1.78, 0.75],
      [-1.78, 0.83],
      [-1.6, 0.83],
      [-1.6, 0.33],
      [-2.6, 0.33],
      [-2.6, 0.83],
    ]),
    zones: [
      {
        id: 'exterior',
        label: 'Diámetro exterior y extremos',
        refs: ['A', 'C', 'D'],
        from: 0,
        to: 1,
        surface: 'outer',
      },
      {
        id: 'ranuras',
        label: 'Ranuras de sellado',
        refs: ['A'],
        from: 0.16,
        to: 0.82,
        surface: 'outer',
      },
      {
        id: 'interior',
        label: 'Alojamiento del vástago',
        refs: ['B'],
        from: 0,
        to: 1,
        surface: 'inner',
      },
    ],
  },
};
export const cylinderPieceIds = Object.keys(cylinderPieces) as CylinderPiece[];
export function dimensionKeys(piece: CylinderPiece) {
  return piece === 'camisa'
    ? ['A1', 'A2', 'A3', 'A4', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I']
    : piece === 'vastago'
      ? ['A1', 'A2', 'A3', 'A4', 'B1', 'B2', 'C', 'D', 'E', 'F', 'G', 'H', 'I']
      : ['A', 'B', 'C', 'D'];
}
export function dimensionRows(
  piece: CylinderPiece,
  values: Record<string, string> = {},
  units: Record<string, string> = {},
) {
  return [...new Set([...dimensionKeys(piece), ...Object.keys(values), ...Object.keys(units)])].map(
    (key) => ({ key, value: values[key] ?? '', unit: units[key] ?? '' }),
  );
}
export function clipProfile(profile: ProfilePoint[], percent: number): ProfilePoint[] {
  if (
    profile.length < 3 ||
    !Number.isFinite(percent) ||
    profile.some((p) => !Number.isFinite(p.axial) || !Number.isFinite(p.radius) || p.radius < 0) ||
    percent <= 0
  )
    return [];
  const copy = profile.map((p) => ({ ...p }));
  if (percent >= 100) return copy;
  const min = Math.min(...profile.map((p) => p.axial)),
    max = Math.max(...profile.map((p) => p.axial)),
    limit = min + ((max - min) * percent) / 100,
    result: ProfilePoint[] = [];
  const points =
    copy[0].axial === copy[copy.length - 1].axial && copy[0].radius === copy[copy.length - 1].radius
      ? copy.slice(0, -1)
      : copy;
  let previous = points[points.length - 1];
  for (const point of points) {
    const inside = point.axial <= limit,
      wasInside = previous.axial <= limit;
    if (inside !== wasInside) {
      const t = (limit - previous.axial) / (point.axial - previous.axial);
      result.push({ axial: limit, radius: previous.radius + t * (point.radius - previous.radius) });
    }
    if (inside) result.push({ ...point });
    previous = point;
  }
  if (result.length >= 3) result.push({ ...result[0] });
  return result;
}
export function cylinderFamily(label: string): CylinderPiece | null {
  const value = label
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
  if (['camisa', 'cilindro / camisa', 'cilindro', 'tubo / camisa'].includes(value)) return 'camisa';
  if (value === 'vastago') return 'vastago';
  if (['tapa principal', 'tapa delantera'].includes(value)) return 'tapa';
  if (['piston', 'piston / embolo', 'embolo'].includes(value)) return 'piston';
  return null;
}
export function profileBounds(piece: CylinderPiece) {
  const p = cylinderPieces[piece].profile;
  return {
    min: Math.min(...p.map((p) => p.axial)),
    max: Math.max(...p.map((p) => p.axial)),
    outer: Math.max(...p.map((p) => p.radius)),
    inner: Math.min(...p.map((p) => p.radius)),
  };
}
export function dimensionAnchor(
  piece: CylinderPiece,
  key: string,
): { axial: number; radius: number; kind: 'diameter' | 'length' } | null {
  const bounds = profileBounds(piece),
    length = bounds.max - bounds.min;
  if ((piece === 'camisa' || piece === 'vastago') && /^A[1-4]$/.test(key))
    return {
      axial: bounds.min + length * (0.18 + (Number(key[1]) - 1) * 0.21),
      radius: piece === 'camisa' ? bounds.inner : bounds.outer,
      kind: 'diameter',
    };
  if ((piece === 'tapa' || piece === 'piston') && ['A', 'B', 'C', 'D'].includes(key))
    return {
      axial: bounds.min + length * (key === 'C' ? 0.9 : key === 'A' ? 0.1 : 0.5),
      radius: key === 'B' ? bounds.inner : bounds.outer,
      kind: key === 'D' ? 'length' : 'diameter',
    };
  if (piece === 'camisa' && ['B', 'C', 'D', 'E'].includes(key))
    return {
      axial: bounds.min + length * (key === 'B' ? 0.05 : 0.5),
      radius: key === 'B' ? bounds.inner : bounds.outer,
      kind: ['D', 'E'].includes(key) ? 'length' : 'diameter',
    };
  return null;
}
export function pointZone(piece: CylinderPiece, axial: number, radius: number) {
  const b = profileBounds(piece),
    t = (axial - b.min) / (b.max - b.min),
    zones = cylinderPieces[piece].zones;
  if (piece === 'vastago') return t < 0.13 ? 'rosca' : 'cromado';
  if (piece === 'camisa')
    return t > 0.88 ? 'boca' : radius < (b.inner + b.outer) / 2 ? 'interior' : 'exterior';
  if (radius < (b.inner + b.outer) / 2) return piece === 'tapa' ? 'sellos' : 'interior';
  return piece === 'piston' && t > 0.16 && t < 0.82 ? 'ranuras' : zones[0].id;
}

export type PhotoToolId =
  'contrast' | 'gamma' | 'grayscale' | 'edges' | 'local-contrast' | 'dark-marks' | 'scratches';
export type PhotoStep = {
  tool: PhotoToolId;
  amount: number;
  radius?: number;
  minArea?: number;
  direction?: 'horizontal' | 'vertical' | 'both';
};
export type EdgeStyle = {
  mode: 'overlay' | 'isolated' | 'outline';
  color: string;
  background: string;
  threshold: number;
};
export type PhotoRecipe = {
  version: 1;
  source?: { id: string; name?: string; rotation?: number };
  roi?: { x: number; y: number; width: number; height: number };
  steps: PhotoStep[];
  edgeStyle?: EdgeStyle;
};
const PHOTO_TOOL_RANGES: Record<PhotoToolId, [number, number]> = {
  'local-contrast': [0, 1],
  'dark-marks': [0, 1],
  scratches: [0, 1],
  contrast: [0, 1],
  gamma: [0.25, 3],
  grayscale: [0, 1],
  edges: [0, 1],
};
function clonePhotoRecipe(recipe: PhotoRecipe): PhotoRecipe {
  if (!recipe || recipe.version !== 1 || !Array.isArray(recipe.steps) || recipe.steps.length > 8)
    throw new Error('Receta no compatible');
  for (const step of recipe.steps) {
    const range = PHOTO_TOOL_RANGES[step?.tool];
    if (
      !range ||
      !Number.isFinite(step.amount) ||
      step.amount < range[0] ||
      step.amount > range[1] ||
      (step.radius !== undefined &&
        (!Number.isInteger(step.radius) || step.radius < 1 || step.radius > 32)) ||
      (step.minArea !== undefined &&
        (!Number.isInteger(step.minArea) || step.minArea < 1 || step.minArea > 10000)) ||
      (step.direction !== undefined && !['horizontal', 'vertical', 'both'].includes(step.direction))
    )
      throw new Error('Parámetro de realce inválido');
  }
  if (
    recipe.source &&
    (typeof recipe.source.id !== 'string' ||
      recipe.source.id.length > 300 ||
      (recipe.source.name !== undefined && typeof recipe.source.name !== 'string') ||
      (recipe.source.rotation !== undefined && ![0, 90, 180, 270].includes(recipe.source.rotation)))
  )
    throw new Error('Referencia de fotografía inválida');
  if (recipe.roi) {
    const r = recipe.roi;
    if (
      ![r.x, r.y, r.width, r.height].every(Number.isFinite) ||
      r.x < 0 ||
      r.y < 0 ||
      r.width <= 0 ||
      r.height <= 0 ||
      r.x + r.width > 1.00000001 ||
      r.y + r.height > 1.00000001
    )
      throw new Error('Zona fuera de la imagen');
  }
  if (recipe.edgeStyle !== undefined) {
    const style = recipe.edgeStyle;
    if (
      !style ||
      !['overlay', 'isolated', 'outline'].includes(style.mode) ||
      ![style.color, style.background].every(
        (color) => typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color),
      ) ||
      !Number.isFinite(style.threshold) ||
      style.threshold < 0 ||
      style.threshold > 0.95
    )
      throw new Error('Estilo de bordes inválido');
  }
  return {
    version: 1,
    ...(recipe.source ? { source: { ...recipe.source } } : {}),
    ...(recipe.roi ? { roi: { ...recipe.roi } } : {}),
    steps: recipe.steps.map((step) => ({ ...step })),
    ...(recipe.edgeStyle ? { edgeStyle: { ...recipe.edgeStyle } } : {}),
  };
}
export type BasicPiece = CylinderPiece | 'intermedio';
export type AssemblyVector = [number, number, number];
export type AssemblyPart = {
  id: string;
  componentId?: string;
  family: BasicPiece;
  label: string;
  offset: AssemblyVector;
};
export type WorkAssessment = 'good' | 'minor' | 'work';
export type WorkAssessmentStatus = WorkAssessment | 'pending';
export const workAssessmentLabels: Record<WorkAssessmentStatus, string> = {
  good: 'Buen estado',
  minor: 'Trabajo menor',
  work: 'Requiere trabajo',
  pending: 'Sin clasificar',
};
export const workAssessmentColors: Record<WorkAssessmentStatus, string> = {
  good: '#2f9461',
  minor: '#d6a61d',
  work: '#c94444',
  pending: '#82949b',
};
export function workAssessmentStatus(value: unknown): WorkAssessmentStatus {
  return value === 'good' || value === 'minor' || value === 'work' ? value : 'pending';
}
export function validateWorkAssessments(value: any) {
  if (value.workAssessments === undefined) return;
  const levels = value.workAssessments;
  if (
    !Array.isArray(levels) ||
    !levels.length ||
    levels.length > 2 ||
    new Set(levels).size !== levels.length ||
    levels.some((v: unknown) => !['good', 'minor', 'work'].includes(v as string)) ||
    (levels.includes('good') && levels.length > 1) ||
    value.workAssessment !== (levels.includes('work') ? 'work' : levels[0])
  )
    throw new Error('Niveles del semáforo inválidos');
}
export function assessmentLevels(value?: {
  workAssessment?: WorkAssessment;
  workAssessments?: WorkAssessment[];
}): WorkAssessmentStatus[] {
  return value?.workAssessments?.length
    ? [...value.workAssessments]
    : [workAssessmentStatus(value?.workAssessment)];
}
export function assessmentFill(levels: WorkAssessmentStatus[]): string {
  return levels.length > 1
    ? `repeating-linear-gradient(135deg,${workAssessmentColors[levels[0]]} 0 6px,${workAssessmentColors[levels[1]]} 6px 12px)`
    : workAssessmentColors[levels[0] || 'pending'];
}
export function assessmentLabel(levels: WorkAssessmentStatus[]): string {
  return levels.map((v) => workAssessmentLabels[v]).join(' + ');
}
export type WorkAssessmentSource =
  { type: 'manual' } | { type: 'classification'; runId: string; status: 'current' | 'stale' };
export type AssessmentState = {
  workAssessment?: WorkAssessment;
  workAssessments?: WorkAssessment[];
  workAssessmentIndependent?: boolean;
  workAssessmentSource?: WorkAssessmentSource;
};
export function pointAssessmentTarget<T extends AssessmentState>(
  point: T | undefined,
  component: T | undefined,
): T | undefined {
  return point?.workAssessment || point?.workAssessmentIndependent ? point : component;
}
export type AssemblyPoint = AssessmentState & {
  id: string;
  partId: string;
  position: AssemblyVector;
  photoIds: string[];
  observation: string;
  photoViews?: { photoId: string; recipe: PhotoRecipe }[];
};
export type AssemblyView = {
  schemaVersion: 1;
  modelVersion: 'basic-v1';
  parts: AssemblyPart[];
  points: AssemblyPoint[];
};
export function assemblyInitialSelection(
  state: AssemblyView,
  input: { componentId?: string; pointId?: string; piece?: CylinderPiece },
) {
  const own = input.componentId
    ? state.parts.find((p) => p.componentId === input.componentId)
    : undefined;
  const point = state.points.find(
    (p) => p.id === input.pointId && (!input.componentId || p.partId === own?.id),
  );
  const first =
    own ||
    (point ? state.parts.find((p) => p.id === point.partId) : undefined) ||
    state.parts.find((p) => p.family === input.piece) ||
    state.parts[0];
  return {
    selected: first?.id || '',
    visible: (input.componentId || point) && first ? [first.id] : state.parts.map((p) => p.id),
    pointId: point && point.partId === first?.id ? point.id : '',
  };
}
export type AssemblyComponent = AssessmentState & {
  id: string;
  tipo: string;
  posicion?: string;
  fotos: {
    id: string;
    nombre: string;
    dataUrl: string;
    rotation?: 0 | 90 | 180 | 270;
    orientationMode?: 'auto' | 'manual';
    naturalWidth?: number;
    naturalHeight?: number;
  }[];
  comentario: string;
  recomendacion: string;
};
export const basicPieceNames: Record<BasicPiece, string> = {
  camisa: 'Camisa',
  vastago: 'Vástago',
  tapa: 'Tapa principal',
  piston: 'Pistón',
  intermedio: 'Cuerpo intermedio',
};
export const basicFamilies = Object.keys(basicPieceNames) as BasicPiece[];
export function defaultAssembly(components: AssemblyComponent[]): AssemblyView {
  const counts: Partial<Record<BasicPiece, number>> = {};
  const parts = components.flatMap((component) => {
    const family: BasicPiece | null =
      cylinderFamily(component.tipo) ||
      (/cuerpo intermedio/i.test(component.tipo) ? 'intermedio' : null);
    if (!family) return [];
    const count = counts[family] || 0;
    counts[family] = count + 1;
    return [
      {
        id: 'part:' + component.id,
        componentId: component.id,
        family,
        label: component.tipo + (component.posicion ? ' · ' + component.posicion : ''),
        offset: [count * 0.5, 0, 0] as AssemblyVector,
      },
    ];
  });
  return { schemaVersion: 1, modelVersion: 'basic-v1', parts, points: [] };
}
export function assemblyPlacement(
  part: AssemblyPart,
  index: number,
  separation: number,
): AssemblyVector {
  const base = part.family === 'intermedio' ? [0, -2.5, 1.5] : cylinderPieces[part.family].exploded;
  return part.offset.map(
    (value, i) =>
      value +
      ((base[i] + (i === 1 ? index * 0.35 : 0)) * Math.max(0, Math.min(100, separation))) / 100,
  ) as AssemblyVector;
}
export function makeAssemblyPoint(
  state: AssemblyView,
  components: AssemblyComponent[],
  input: AssemblyPoint,
): AssemblyPoint {
  validateWorkAssessments(input);
  if (
    input.workAssessment !== undefined &&
    !['good', 'minor', 'work'].includes(input.workAssessment)
  )
    throw new Error('Estado del semáforo inválido');
  const part = state.parts.find((part) => part.id === input.partId),
    component = components.find((component) => component.id === part?.componentId);
  if (!part || !component) throw new Error('Vincula la pieza con un componente del informe.');
  if (state.points.some((point) => point.id === input.id)) throw new Error('El punto ya existe.');
  if (
    input.position.length !== 3 ||
    input.position.some((value) => !Number.isFinite(value) || Math.abs(value) > 100)
  )
    throw new Error('Posición del punto no válida.');
  if (
    !input.photoIds.length ||
    input.photoIds.some((id) => !component.fotos.some((photo) => photo.id === id))
  )
    throw new Error('Selecciona fotos de esta pieza.');
  validatePointPhotoViews(input);
  return { ...input, position: [...input.position], photoIds: [...new Set(input.photoIds)] };
}
export function validatePointPhotoViews(point: AssemblyPoint) {
  if (point.photoViews === undefined) return;
  if (!Array.isArray(point.photoViews) || point.photoViews.length > 200)
    throw new Error('Vistas de fotografía inválidas');
  const seen = new Set<string>();
  for (const view of point.photoViews) {
    if (
      !view ||
      typeof view.photoId !== 'string' ||
      !point.photoIds.includes(view.photoId) ||
      seen.has(view.photoId) ||
      view.recipe?.source?.id !== view.photoId
    )
      throw new Error('La vista requiere una foto propia del punto y una fuente coincidente');
    seen.add(view.photoId);
    clonePhotoRecipe(view.recipe);
  }
}
export function pointPhotoRecipe(point: AssemblyPoint, photoId: string) {
  const view = point.photoViews?.find((view) => view.photoId === photoId);
  return view ? clonePhotoRecipe(view.recipe) : undefined;
}
export function rememberPointPhotoView(
  point: AssemblyPoint,
  photoId: string,
  recipe: PhotoRecipe,
): AssemblyPoint {
  const views =
    point.photoViews
      ?.filter((view) => view.photoId !== photoId)
      .map((view) => ({ photoId: view.photoId, recipe: clonePhotoRecipe(view.recipe) })) || [];
  const next = { ...point, photoViews: [...views, { photoId, recipe: clonePhotoRecipe(recipe) }] };
  validatePointPhotoViews(next);
  return next;
}
export function pointWithPhotos(point: AssemblyPoint, photoIds: string[]): AssemblyPoint {
  const next = {
    ...point,
    photoIds: [...new Set(photoIds)],
    ...(point.photoViews
      ? {
          photoViews: point.photoViews
            .filter((view) => photoIds.includes(view.photoId))
            .map((view) => ({ photoId: view.photoId, recipe: clonePhotoRecipe(view.recipe) })),
        }
      : {}),
  };
  validatePointPhotoViews(next);
  return next;
}
export function assemblyPointDetails(
  state: AssemblyView,
  components: AssemblyComponent[],
  point: AssemblyPoint,
) {
  const part = state.parts.find((part) => part.id === point.partId),
    component = components.find((component) => component.id === part?.componentId);
  const photos = (component?.fotos || []).filter((photo) => point.photoIds.includes(photo.id));
  return {
    part,
    component,
    photos,
    observation: point.observation.trim() ? point.observation : component?.comentario || '',
    recommendation: component?.recomendacion || '',
    missingPhotoIds: point.photoIds.filter((id) => !photos.some((photo) => photo.id === id)),
  };
}

export const assemblyDefaultSeparation = 0;
export type AssemblyReference = {
  id: string;
  partId: string;
  pointId?: string;
  kind: 'point' | 'component';
  status: WorkAssessmentStatus;
  levels: WorkAssessmentStatus[];
  position: AssemblyVector;
  label: string;
  description: string;
};
export function assemblyPartLevels(
  state: AssemblyView,
  components: AssemblyComponent[],
  partId: string,
): WorkAssessmentStatus[] {
  const part = state.parts.find((p) => p.id === partId),
    component = components.find((c) => c.id === part?.componentId),
    levels = new Set<WorkAssessmentStatus>([
      ...assessmentLevels(component),
      ...state.points
        .filter((p) => p.partId === partId)
        .flatMap((p) => assessmentLevels(pointAssessmentTarget<AssessmentState>(p, component))),
    ]);
  const jobs = (['minor', 'work'] as const).filter((v) => levels.has(v));
  return jobs.length ? jobs : levels.has('good') ? ['good'] : ['pending'];
}
/** Display references only: they never create or alter saved diagnostic points. */
export function assemblyReferences(
  state: AssemblyView,
  components: AssemblyComponent[],
): AssemblyReference[] {
  const references: AssemblyReference[] = [];
  for (const [index, point] of state.points.entries()) {
    const part = state.parts.find((part) => part.id === point.partId);
    if (!part) continue;
    const component = components.find((c) => c.id === part.componentId);
    const target = pointAssessmentTarget<AssessmentState>(point, component);
    references.push({
      id: 'point:' + point.id,
      pointId: point.id,
      partId: part.id,
      kind: 'point',
      status: workAssessmentStatus(target?.workAssessment),
      levels: assessmentLevels(target),
      position: [...point.position],
      label:
        point.id === 'draft' ? 'Nuevo punto' : `${index + 1} · ${basicPieceNames[part.family]}`,
      description: 'Abrir punto ' + (index + 1) + ' de ' + part.label,
    });
  }
  for (const part of state.parts) {
    if (state.points.some((point) => point.partId === part.id)) continue;
    const component = components.find((component) => component.id === part.componentId);
    if (
      !component?.fotos.length ||
      !(component.comentario.trim() || component.recomendacion.trim())
    )
      continue;
    const bounds =
      part.family === 'intermedio'
        ? { min: -1.7, max: 1.7, outer: 0.78 }
        : profileBounds(part.family);
    references.push({
      id: 'piece:' + part.id,
      partId: part.id,
      kind: 'component',
      status: workAssessmentStatus(component.workAssessment),
      levels: assessmentLevels(component),
      position: [bounds.outer, (bounds.min + bounds.max) / 2, 0],
      label: basicPieceNames[part.family],
      description: 'Ver observaciones de ' + part.label + ' · referencia aproximada',
    });
  }
  return references;
}
export type AssemblyCalloutAnchor = { id: string; x: number; y: number };
export type AssemblyCallout = {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  anchorX: number;
  anchorY: number;
  side: 'left' | 'right';
};
export function assemblyCurrentCallouts(
  anchors: AssemblyCalloutAnchor[],
  references: AssemblyReference[],
  visible: string[],
  width: number,
  height: number,
  selectedId = '',
  preferredSides?: Record<string, 'left' | 'right'>,
): AssemblyCallout[] {
  const current = new Set(
    references
      .filter((reference) => visible.includes(reference.partId))
      .map((reference) => reference.id),
  );
  return assemblyCalloutLayout(
    anchors.filter((anchor) => current.has(anchor.id)),
    width,
    height,
    selectedId,
    preferredSides,
  );
}
export function assemblyCalloutLayout(
  anchors: AssemblyCalloutAnchor[],
  width: number,
  height: number,
  selectedId = '',
  preferredSides?: Record<string, 'left' | 'right'>,
): AssemblyCallout[] {
  if (width < 160 || height < 80) return [];
  const pad = 10,
    gap = 8,
    labelHeight = 38,
    labelWidth = Math.min(140, Math.max(110, width * 0.27), (width - 3 * pad) / 2),
    capacity = Math.max(1, Math.floor((height - 2 * pad + gap) / (labelHeight + gap)));
  const valid = anchors.filter(
    (a) =>
      Number.isFinite(a.x) &&
      Number.isFinite(a.y) &&
      a.x >= 0 &&
      a.x <= width &&
      a.y >= 0 &&
      a.y <= height,
  );
  const shown = valid.slice(0, capacity * 2),
    selected = valid.find((a) => a.id === selectedId);
  if (selected && !shown.some((a) => a.id === selected.id)) shown[shown.length - 1] = selected;
  const groups: { left: AssemblyCalloutAnchor[]; right: AssemblyCalloutAnchor[] } = {
    left: [],
    right: [],
  };
  for (const anchor of [...shown].sort((a, b) => a.y - b.y || a.id.localeCompare(b.id))) {
    const preferred = preferredSides?.[anchor.id];
    let side: 'left' | 'right' = preferred || (anchor.x < width / 2 ? 'left' : 'right');
    if (
      groups[side].length >= capacity ||
      (!preferred && groups[side].length > groups[side === 'left' ? 'right' : 'left'].length)
    )
      side = side === 'left' ? 'right' : 'left';
    groups[side].push(anchor);
  }
  const result: AssemblyCallout[] = [];
  for (const side of ['left', 'right'] as const) {
    const group = groups[side].sort((a, b) => a.y - b.y);
    let nextY = pad;
    const items = group.map((anchor) => {
      const y = Math.max(nextY, Math.min(height - pad - labelHeight, anchor.y - labelHeight / 2));
      nextY = y + labelHeight + gap;
      return {
        id: anchor.id,
        x: side === 'left' ? pad : width - pad - labelWidth,
        y,
        width: labelWidth,
        height: labelHeight,
        anchorX: anchor.x,
        anchorY: anchor.y,
        side,
      };
    });
    for (let i = items.length - 1; i >= 0; i--) {
      const max =
        i === items.length - 1 ? height - pad - labelHeight : items[i + 1].y - labelHeight - gap;
      items[i].y = Math.min(items[i].y, max);
    }
    result.push(...items);
  }
  return result;
}
