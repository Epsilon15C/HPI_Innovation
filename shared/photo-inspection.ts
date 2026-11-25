import { localContrast, localizedResponse } from './localized-photo.js';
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
export type PhotoPixels = { width: number; height: number; data: Uint8ClampedArray };
export const PHOTO_INSPECTION_TOOLS = [
  { id: 'local-contrast', label: 'Detalle natural', min: 0, max: 1, initial: 0.45 },
  { id: 'dark-marks', label: 'Marcas oscuras', min: 0, max: 1, initial: 0.7 },
  { id: 'scratches', label: 'Rayas', min: 0, max: 1, initial: 0.65 },
  { id: 'contrast', label: 'Contraste', min: 0, max: 1, initial: 0.8 },
  { id: 'gamma', label: 'Iluminación', min: 0.25, max: 3, initial: 1.5 },
  { id: 'grayscale', label: 'Grises', min: 0, max: 1, initial: 1 },
  { id: 'edges', label: 'Bordes', min: 0, max: 1, initial: 0.8 },
] as const;
export function inspectionDimensions(width: number, height: number, maxSide = 1600) {
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width <= 0 ||
    height <= 0 ||
    !Number.isInteger(maxSide) ||
    maxSide < 1 ||
    maxSide > 1600
  )
    throw new Error('Dimensiones inválidas');
  const scale = Math.min(1, maxSide / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}
export function validatePhotoRecipe(recipe: PhotoRecipe): void {
  if (!recipe || recipe.version !== 1 || !Array.isArray(recipe.steps) || recipe.steps.length > 8)
    throw new Error('Receta no compatible');
  for (const step of recipe.steps) {
    const tool = PHOTO_INSPECTION_TOOLS.find((t) => t.id === step?.tool);
    if (
      !tool ||
      !Number.isFinite(step.amount) ||
      step.amount < tool.min ||
      step.amount > tool.max ||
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
}
export function clonePhotoRecipe(recipe: PhotoRecipe): PhotoRecipe {
  validatePhotoRecipe(recipe);
  return {
    version: 1,
    ...(recipe.source ? { source: { ...recipe.source } } : {}),
    ...(recipe.roi ? { roi: { ...recipe.roi } } : {}),
    steps: recipe.steps.map((step) => ({ ...step })),
    ...(recipe.edgeStyle ? { edgeStyle: { ...recipe.edgeStyle } } : {}),
  };
}
const rgb = (color: string) =>
  [1, 3, 5].map((start) => parseInt(color.slice(start, start + 2), 16));
const luminance = (data: Uint8ClampedArray, i: number) =>
  0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
export function applyPhotoRecipe(
  source: PhotoPixels,
  recipe: PhotoRecipe,
): PhotoPixels & { recipe: PhotoRecipe } {
  validatePhotoRecipe(recipe);
  const { width: sw, height: sh } = source;
  if (
    !Number.isInteger(sw) ||
    !Number.isInteger(sh) ||
    sw <= 0 ||
    sh <= 0 ||
    Math.max(sw, sh) > 1600 ||
    !(source.data instanceof Uint8ClampedArray) ||
    source.data.length !== sw * sh * 4
  )
    throw new Error('Imagen de análisis inválida o mayor de 1600 px');
  const r = recipe.roi,
    x = r ? Math.min(sw - 1, Math.floor(r.x * sw)) : 0,
    y = r ? Math.min(sh - 1, Math.floor(r.y * sh)) : 0;
  const width = r ? Math.min(sw - x, Math.max(1, Math.round(r.width * sw))) : sw,
    height = r ? Math.min(sh - y, Math.max(1, Math.round(r.height * sh))) : sh;
  let data = new Uint8ClampedArray(width * height * 4);
  for (let row = 0; row < height; row++)
    data.set(
      source.data.subarray(((row + y) * sw + x) * 4, ((row + y) * sw + x + width) * 4),
      row * width * 4,
    );
  for (const step of recipe.steps) {
    if (step.amount === 0) continue;
    const previous = data;
    data = new Uint8ClampedArray(previous);
    if (step.tool === 'local-contrast') {
      data = localContrast(previous, width, height, step.radius ?? 12, step.amount);
      continue;
    }
    if (step.tool === 'dark-marks' || step.tool === 'scratches') {
      const style = recipe.edgeStyle || {
          mode: 'overlay',
          color: '#ffcc00',
          background: '#101820',
          threshold: 0.15,
        },
        strength = localizedResponse(previous, width, height, step, style.threshold),
        ink = rgb(style.color),
        background = rgb(style.background);
      for (let at = 0; at < strength.length; at++) {
        const x = at % width,
          y = Math.floor(at / width),
          cut = style.threshold * 255,
          boundary =
            strength[at] > cut &&
            (x === 0 ||
              x === width - 1 ||
              y === 0 ||
              y === height - 1 ||
              strength[at - 1] <= cut ||
              strength[at + 1] <= cut ||
              strength[at - width] <= cut ||
              strength[at + width] <= cut),
          alpha =
            style.mode === 'outline'
              ? boundary
                ? step.amount
                : 0
              : Math.max(0, (strength[at] / 255 - style.threshold) / (1 - style.threshold)) *
                step.amount,
          i = at * 4;
        for (let c = 0; c < 3; c++)
          data[i + c] =
            (style.mode === 'isolated' ? background[c] : previous[i + c]) * (1 - alpha) +
            ink[c] * alpha;
      }
      continue;
    }
    if (step.tool === 'edges') {
      const style = recipe.edgeStyle,
        ink = style ? rgb(style.color) : [],
        background = style ? rgb(style.background) : [];
      const gray = new Float32Array(width * height);
      for (let i = 0; i < gray.length; i++) gray[i] = luminance(previous, i * 4);
      const sample = (xx: number, yy: number) =>
        gray[Math.max(0, Math.min(height - 1, yy)) * width + Math.max(0, Math.min(width - 1, xx))];
      for (let yy = 0; yy < height; yy++)
        for (let xx = 0; xx < width; xx++) {
          const gx =
            -sample(xx - 1, yy - 1) +
            sample(xx + 1, yy - 1) -
            2 * sample(xx - 1, yy) +
            2 * sample(xx + 1, yy) -
            sample(xx - 1, yy + 1) +
            sample(xx + 1, yy + 1);
          const gy =
            -sample(xx - 1, yy - 1) -
            2 * sample(xx, yy - 1) -
            sample(xx + 1, yy - 1) +
            sample(xx - 1, yy + 1) +
            2 * sample(xx, yy + 1) +
            sample(xx + 1, yy + 1);
          const edge = Math.min(255, Math.hypot(gx, gy)),
            i = (yy * width + xx) * 4;
          const alpha = style
            ? Math.max(0, (edge / 255 - style.threshold) / (1 - style.threshold)) * step.amount
            : 0;
          for (let channel = 0; channel < 3; channel++)
            data[i + channel] = style
              ? (style.mode === 'isolated' ? background[channel] : previous[i + channel]) *
                  (1 - alpha) +
                ink[channel] * alpha
              : previous[i + channel] * (1 - step.amount) + edge * step.amount;
        }
    } else {
      let low = 0,
        high = 255;
      if (step.tool === 'contrast') {
        const histogram = new Uint32Array(256);
        let count = 0;
        for (let i = 0; i < previous.length; i += 4)
          if (previous[i + 3]) {
            histogram[Math.round(luminance(previous, i))]++;
            count++;
          }
        const cut = count * 0.02;
        let total = 0;
        while (low < 255 && total + histogram[low] <= cut) total += histogram[low++];
        total = 0;
        while (high > 0 && total + histogram[high] <= cut) total += histogram[high--];
      }
      for (let i = 0; i < previous.length; i += 4)
        for (let channel = 0; channel < 3; channel++) {
          const value = previous[i + channel];
          const enhanced =
            step.tool === 'grayscale'
              ? luminance(previous, i)
              : step.tool === 'gamma'
                ? 255 * Math.pow(value / 255, 1 / step.amount)
                : high > low
                  ? ((value - low) * 255) / (high - low)
                  : value;
          data[i + channel] =
            step.tool === 'gamma' ? enhanced : value * (1 - step.amount) + enhanced * step.amount;
        }
    }
  }
  return { width, height, data, recipe: clonePhotoRecipe(recipe) };
}
