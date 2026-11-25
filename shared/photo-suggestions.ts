import {
  clonePhotoRecipe,
  validatePhotoRecipe,
  inspectionDimensions,
  type PhotoPixels,
  type PhotoRecipe,
} from './photo-inspection.js';
export type PhotoDescriptor = { version: 1; values: number[] };
export type SuggestionCase = {
  id: string;
  ot: string;
  page: number;
  group: string;
  utility: 'detalle_visible' | 'contraste_limitado' | 'referencia_iluminacion';
  whole: PhotoDescriptor;
  zone: PhotoDescriptor;
  recipe: PhotoRecipe;
};
export type SuggestionPool = { version: 1; selectionSha256: string; cases: SuggestionCase[] };
export type PhotoSuggestion = {
  label: string;
  distance: number;
  reference: Pick<SuggestionCase, 'id' | 'ot' | 'page' | 'group' | 'utility'>;
  recipe: PhotoRecipe;
};
export type FilterUndo = { before: PhotoRecipe; appliedKey: string };
// Descriptive features only. No learned weights, semantic labels or damage probabilities.
export function describePhoto(source: PhotoPixels, roi?: PhotoRecipe['roi']): PhotoDescriptor {
  inspectionDimensions(source.width, source.height);
  if (
    Math.max(source.width, source.height) > 1600 ||
    !(source.data instanceof Uint8ClampedArray) ||
    source.data.length !== source.width * source.height * 4
  )
    throw new Error('Imagen de análisis inválida');
  validatePhotoRecipe({ version: 1, steps: [], ...(roi ? { roi } : {}) });
  const x = roi ? Math.floor(roi.x * source.width) : 0,
    y = roi ? Math.floor(roi.y * source.height) : 0,
    w = roi
      ? Math.min(source.width - x, Math.max(1, Math.round(roi.width * source.width)))
      : source.width,
    h = roi
      ? Math.min(source.height - y, Math.max(1, Math.round(roi.height * source.height)))
      : source.height;
  const sw = Math.min(64, w),
    sh = Math.min(64, h),
    gray = new Float64Array(sw * sh),
    valid = new Uint8Array(sw * sh),
    hist = Array(8).fill(0),
    rgb = [0, 0, 0];
  let count = 0,
    sum = 0,
    sq = 0,
    saturation = 0,
    dark = 0,
    bright = 0,
    low = 1,
    high = 0,
    gx = 0,
    gy = 0,
    edges = 0,
    pairsX = 0,
    pairsY = 0,
    pairs = 0;
  for (let row = 0; row < sh; row++)
    for (let col = 0; col < sw; col++) {
      const px = Math.min(source.width - 1, x + Math.floor(((col + 0.5) * w) / sw)),
        py = Math.min(source.height - 1, y + Math.floor(((row + 0.5) * h) / sh)),
        i = (py * source.width + px) * 4,
        at = row * sw + col;
      if (source.data[i + 3] < 13) continue;
      const r = source.data[i] / 255,
        g = source.data[i + 1] / 255,
        b = source.data[i + 2] / 255,
        luma = 0.2126 * r + 0.7152 * g + 0.0722 * b,
        max = Math.max(r, g, b),
        min = Math.min(r, g, b);
      valid[at] = 1;
      gray[at] = luma;
      hist[Math.min(7, Math.floor(luma * 8))]++;
      rgb[0] += r;
      rgb[1] += g;
      rgb[2] += b;
      count++;
      sum += luma;
      sq += luma * luma;
      saturation += max > 0 ? (max - min) / max : 0;
      dark += Number(luma < 0.18);
      bright += Number(luma > 0.88);
      low = Math.min(low, luma);
      high = Math.max(high, luma);
    }
  for (let row = 0; row < sh; row++)
    for (let col = 0; col < sw; col++) {
      const i = row * sw + col;
      if (!valid[i]) continue;
      let dx = 0,
        dy = 0,
        has = false;
      if (col && valid[i - 1]) {
        dx = Math.abs(gray[i] - gray[i - 1]);
        gx += dx;
        pairsX++;
        has = true;
      }
      if (row && valid[i - sw]) {
        dy = Math.abs(gray[i] - gray[i - sw]);
        gy += dy;
        pairsY++;
        has = true;
      }
      if (has) {
        pairs++;
        edges += Number(Math.hypot(dx, dy) > 0.12);
      }
    }
  if (!count) return { version: 1, values: Array(20).fill(0) };
  const values = [
    ...hist.map((v) => v / count),
    ...rgb.map((v) => v / count),
    saturation / count,
    Math.sqrt(Math.max(0, sq / count - (sum / count) ** 2)),
    dark / count,
    bright / count,
    gx / Math.max(1, pairsX),
    gy / Math.max(1, pairsY),
    edges / Math.max(1, pairs),
    high - low,
    count / (sw * sh),
  ];
  return {
    version: 1,
    values: values.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 1e6) / 1e6),
  };
}
function validDescriptor(value: PhotoDescriptor) {
  if (
    !value ||
    value.version !== 1 ||
    !Array.isArray(value.values) ||
    value.values.length !== 20 ||
    !value.values.every((v) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1)
  )
    throw new Error('Descriptor del pool inválido');
}
export function validateSuggestionPool(value: unknown): asserts value is SuggestionPool {
  const pool = value as SuggestionPool;
  if (
    !pool ||
    pool.version !== 1 ||
    typeof pool.selectionSha256 !== 'string' ||
    !/^[a-f0-9]{64}$/.test(pool.selectionSha256) ||
    !Array.isArray(pool.cases) ||
    pool.cases.length > 1000
  )
    throw new Error('Índice de sugerencias inválido');
  const ids = new Set<string>();
  for (const c of pool.cases) {
    if (
      !c ||
      typeof c.id !== 'string' ||
      !/^CASO-\d{3}$/.test(c.id) ||
      ids.has(c.id) ||
      typeof c.ot !== 'string' ||
      !c.ot.trim() ||
      c.ot.length > 100 ||
      !Number.isInteger(c.page) ||
      c.page < 1 ||
      typeof c.group !== 'string' ||
      c.group.length > 120 ||
      !['detalle_visible', 'contraste_limitado', 'referencia_iluminacion'].includes(c.utility)
    )
      throw new Error('Caso de sugerencia inválido');
    ids.add(c.id);
    validDescriptor(c.whole);
    validDescriptor(c.zone);
    validatePhotoRecipe(c.recipe);
  }
}
const weights = [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0.5, 2, 1, 1, 2, 2, 2, 1, 0.5],
  weightSum = weights.reduce((a, b) => a + b, 0);
const family = (recipe: PhotoRecipe) => recipe.steps.map((step) => step.tool).join('+');
function label(recipe: PhotoRecipe) {
  const tools = family(recipe);
  return tools === 'local-contrast'
    ? recipe.steps[0].amount <= 0.3
      ? 'Detalle suave'
      : 'Detalle natural'
    : tools === 'gamma+local-contrast'
      ? 'Iluminar detalle'
      : tools === 'dark-marks'
        ? 'Marcas oscuras'
        : tools === 'scratches'
          ? 'Rayas finas'
          : tools === 'gamma'
            ? 'Iluminación'
            : tools === 'edges'
              ? 'Bordes'
              : 'Contraste y detalle';
}
export function rankPhotoSuggestions(
  query: PhotoDescriptor,
  pool: SuggestionPool,
  zone: boolean,
): PhotoSuggestion[] {
  validDescriptor(query);
  validateSuggestionPool(pool);
  if (query.values[12] < 0.002 || query.values[19] < 0.05) return [];
  const candidates = pool.cases
    .filter((c) => c.utility !== 'referencia_iluminacion' && c.recipe.steps.length > 0)
    .map((c) => {
      const ref = zone ? c.zone : c.whole,
        distance =
          Math.sqrt(
            query.values.reduce((sum, v, i) => sum + weights[i] * (v - ref.values[i]) ** 2, 0) /
              weightSum,
          ) + (c.utility === 'contraste_limitado' ? 0.04 : 0);
      return {
        label: label(c.recipe),
        distance,
        reference: { id: c.id, ot: c.ot, page: c.page, group: c.group, utility: c.utility },
        recipe: clonePhotoRecipe(c.recipe),
      };
    })
    .filter((c) => c.distance <= 0.42)
    .sort((a, b) => a.distance - b.distance || a.reference.id.localeCompare(b.reference.id));
  const seen = new Set<string>();
  return candidates
    .filter((c) => {
      const key = family(c.recipe);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 3);
}
export function filterSettingsKey(recipe: PhotoRecipe) {
  return JSON.stringify({
    steps: recipe.steps.map((s) => ({
      tool: s.tool,
      amount: s.amount,
      radius: s.radius,
      minArea: s.minArea,
      direction: s.direction,
    })),
    edgeStyle: recipe.edgeStyle
      ? {
          mode: recipe.edgeStyle.mode,
          color: recipe.edgeStyle.color,
          background: recipe.edgeStyle.background,
          threshold: recipe.edgeStyle.threshold,
        }
      : undefined,
  });
}
export function trySuggestedFilters(
  current: PhotoRecipe,
  suggestion: PhotoSuggestion,
): { recipe: PhotoRecipe; undo: FilterUndo } {
  const before = clonePhotoRecipe(current),
    filters = clonePhotoRecipe(suggestion.recipe),
    recipe = clonePhotoRecipe({ ...before, steps: filters.steps, edgeStyle: filters.edgeStyle });
  return { recipe, undo: { before, appliedKey: filterSettingsKey(recipe) } };
}
export function undoSuggestedFilters(current: PhotoRecipe, undo: FilterUndo): PhotoRecipe | null {
  if (filterSettingsKey(current) !== undo.appliedKey) return null;
  const before = clonePhotoRecipe(undo.before);
  return clonePhotoRecipe({ ...current, steps: before.steps, edgeStyle: before.edgeStyle });
}
