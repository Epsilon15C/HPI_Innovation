export function validateWorkAssessments(value: any) {
  const source = value.workAssessmentSource;
  if (
    value.workAssessmentIndependent !== undefined &&
    typeof value.workAssessmentIndependent !== 'boolean'
  )
    throw new Error('Origen del semáforo inválido');
  if (source !== undefined) {
    if (
      !source ||
      typeof source !== 'object' ||
      Array.isArray(source) ||
      !['manual', 'classification'].includes(source.type) ||
      Object.keys(source).some((key) => !['type', 'runId', 'status'].includes(key))
    )
      throw new Error('Origen del semáforo inválido');
    if (
      (source.type === 'manual' && (source.runId !== undefined || source.status !== undefined)) ||
      (source.type === 'classification' &&
        (!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(
          source.runId || '',
        ) ||
          !['current', 'stale'].includes(source.status)))
    )
      throw new Error('Origen del semáforo inválido');
  }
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
const id = { type: 'string', minLength: 1, maxLength: 200 },
  vector = {
    type: 'array',
    minItems: 3,
    maxItems: 3,
    items: { type: 'number', minimum: -100, maximum: 100 },
  };
const color = { type: 'string', pattern: '^#[0-9a-fA-F]{6}$' },
  fraction = { type: 'number', minimum: 0, maximum: 1 };
const photoRecipeSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['version', 'source', 'steps'],
  properties: {
    version: { const: 1 },
    source: {
      type: 'object',
      additionalProperties: false,
      required: ['id'],
      properties: {
        id,
        name: { type: 'string', maxLength: 1000 },
        rotation: { enum: [0, 90, 180, 270] },
      },
    },
    roi: {
      type: 'object',
      additionalProperties: false,
      required: ['x', 'y', 'width', 'height'],
      properties: { x: fraction, y: fraction, width: fraction, height: fraction },
    },
    steps: {
      type: 'array',
      maxItems: 8,
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['tool', 'amount'],
        properties: {
          tool: {
            enum: [
              'contrast',
              'gamma',
              'grayscale',
              'edges',
              'local-contrast',
              'dark-marks',
              'scratches',
            ],
          },
          amount: { type: 'number', minimum: 0, maximum: 3 },
          radius: { type: 'integer', minimum: 1, maximum: 32 },
          minArea: { type: 'integer', minimum: 1, maximum: 10000 },
          direction: { enum: ['horizontal', 'vertical', 'both'] },
        },
      },
    },
    edgeStyle: {
      type: 'object',
      additionalProperties: false,
      required: ['mode', 'color', 'background', 'threshold'],
      properties: {
        mode: { enum: ['overlay', 'isolated', 'outline'] },
        color,
        background: color,
        threshold: { type: 'number', minimum: 0, maximum: 0.95 },
      },
    },
  },
};
function validateRawPhotoViews(point: any) {
  if (point?.photoViews === undefined) return;
  const reject = (): never => {
    throw Object.assign(new Error('Vista de fotografía o receta inválida'), { statusCode: 400 });
  };
  if (
    !Array.isArray(point.photoViews) ||
    point.photoViews.length > 200 ||
    !Array.isArray(point.photoIds)
  )
    reject();
  const seen = new Set<string>(),
    ranges: Record<string, [number, number]> = {
      contrast: [0, 1],
      gamma: [0.25, 3],
      grayscale: [0, 1],
      edges: [0, 1],
      'local-contrast': [0, 1],
      'dark-marks': [0, 1],
      scratches: [0, 1],
    };
  for (const view of point.photoViews) {
    const recipe = view?.recipe;
    if (
      !view ||
      typeof view.photoId !== 'string' ||
      seen.has(view.photoId) ||
      !point.photoIds.includes(view.photoId) ||
      !recipe ||
      recipe.version !== 1 ||
      recipe.source?.id !== view.photoId ||
      !Array.isArray(recipe.steps) ||
      recipe.steps.length > 8
    )
      reject();
    seen.add(view.photoId);
    if (
      (recipe.source.rotation !== undefined &&
        ![0, 90, 180, 270].includes(recipe.source.rotation)) ||
      (recipe.source.name !== undefined && typeof recipe.source.name !== 'string')
    )
      reject();
    for (const step of recipe.steps) {
      const range = ranges[step?.tool];
      if (
        !range ||
        !Number.isFinite(step.amount) ||
        step.amount < range[0] ||
        step.amount > range[1] ||
        (step.radius !== undefined &&
          (!Number.isInteger(step.radius) || step.radius < 1 || step.radius > 32)) ||
        (step.minArea !== undefined &&
          (!Number.isInteger(step.minArea) || step.minArea < 1 || step.minArea > 10000)) ||
        (step.direction !== undefined &&
          !['horizontal', 'vertical', 'both'].includes(step.direction))
      )
        reject();
    }
    if (recipe.roi !== undefined) {
      const r = recipe.roi;
      if (
        !r ||
        ![r.x, r.y, r.width, r.height].every(Number.isFinite) ||
        r.x < 0 ||
        r.y < 0 ||
        r.width <= 0 ||
        r.height <= 0 ||
        r.x + r.width > 1.00000001 ||
        r.y + r.height > 1.00000001
      )
        reject();
    }
    if (recipe.edgeStyle !== undefined) {
      const s = recipe.edgeStyle;
      if (
        !s ||
        !['overlay', 'isolated', 'outline'].includes(s.mode) ||
        ![s.color, s.background].every((c) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c)) ||
        !Number.isFinite(s.threshold) ||
        s.threshold < 0 ||
        s.threshold > 0.95
      )
        reject();
    }
  }
}
// Before AJV coercion: null/string coordinates must never silently become zero/numbers.
export function validateRawAssemblyVectors(content: any) {
  const state = content?.assemblyView;
  if (!state || typeof state !== 'object') return;
  const vectors = [
    ...(Array.isArray(state.parts) ? state.parts.map((part: any) => part?.offset) : []),
    ...(Array.isArray(state.points) ? state.points.map((point: any) => point?.position) : []),
  ];
  if (
    vectors.some(
      (value) =>
        !Array.isArray(value) ||
        value.length !== 3 ||
        value.some(
          (coordinate) =>
            typeof coordinate !== 'number' ||
            !Number.isFinite(coordinate) ||
            Math.abs(coordinate) > 100,
        ),
    )
  )
    throw Object.assign(new Error('Coordenadas 3D inválidas'), { statusCode: 400 });
  if (Array.isArray(state.points))
    state.points.forEach((point: any) => {
      if (
        point.workAssessment !== undefined &&
        !['good', 'minor', 'work'].includes(point.workAssessment)
      )
        throw Object.assign(new Error('Estado del semáforo inválido'), { statusCode: 400 });
      try {
        validateWorkAssessments(point);
      } catch (error) {
        throw Object.assign(error as Error, { statusCode: 400 });
      }
      validateRawPhotoViews(point);
    });
}
export const assemblyViewSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['schemaVersion', 'modelVersion', 'parts', 'points'],
  properties: {
    schemaVersion: { const: 1 },
    modelVersion: { const: 'basic-v1' },
    parts: {
      type: 'array',
      maxItems: 32,
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'family', 'label', 'offset'],
        properties: {
          id,
          componentId: id,
          family: { enum: ['camisa', 'vastago', 'tapa', 'piston', 'intermedio'] },
          label: { type: 'string', maxLength: 200 },
          offset: vector,
        },
      },
    },
    points: {
      type: 'array',
      maxItems: 2000,
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'partId', 'position', 'photoIds', 'observation'],
        properties: {
          id,
          partId: id,
          position: vector,
          photoIds: { type: 'array', minItems: 1, maxItems: 200, uniqueItems: true, items: id },
          observation: { type: 'string', maxLength: 20000 },
          workAssessment: { enum: ['good', 'minor', 'work'] },
          workAssessmentIndependent: { type: 'boolean' },
          workAssessmentSource: { type: 'object', additionalProperties: true },
          workAssessments: {
            type: 'array',
            minItems: 1,
            maxItems: 2,
            uniqueItems: true,
            items: { enum: ['good', 'minor', 'work'] },
          },
          photoViews: {
            type: 'array',
            maxItems: 200,
            items: {
              type: 'object',
              additionalProperties: false,
              required: ['photoId', 'recipe'],
              properties: { photoId: id, recipe: photoRecipeSchema },
            },
          },
        },
      },
    },
  },
};
export function validateAssemblyReferences(content: any) {
  const state = content.assemblyView;
  if (!state) return;
  const reject = (message: string): never => {
    throw Object.assign(new Error(message), { statusCode: 400 });
  };
  if (
    new Set(state.parts.map((part: any) => part.id)).size !== state.parts.length ||
    new Set(state.points.map((point: any) => point.id)).size !== state.points.length
  )
    reject('Identificadores 3D duplicados');
  const allPhotos = new Set(
    content.componentesEvaluados.flatMap((component: any) =>
      component.fotos.map((photo: any) => photo.id),
    ),
  );
  for (const point of state.points) {
    const part = state.parts.find((part: any) => part.id === point.partId);
    if (!part) reject('La pieza del punto no existe');
    if (!part.componentId) reject('El punto requiere un componente del informe');
    const component = content.componentesEvaluados.find(
      (component: any) => component.id === part.componentId,
    );
    // A removed component/photo stays pending. Never resolve it against another piece.
    if (
      component &&
      point.photoIds.some(
        (id: string) => allPhotos.has(id) && !component.fotos.some((photo: any) => photo.id === id),
      )
    )
      reject('La foto del punto pertenece a otra pieza');
  }
}
