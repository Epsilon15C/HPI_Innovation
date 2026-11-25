import type { PhotoStep } from './photo-inspection.js';
const gray = (pixels: Uint8ClampedArray) => {
  const out = new Float32Array(pixels.length / 4);
  for (let i = 0; i < out.length; i++)
    out[i] = 0.2126 * pixels[i * 4] + 0.7152 * pixels[i * 4 + 1] + 0.0722 * pixels[i * 4 + 2];
  return out;
};
// Sliding monotone deque: O(pixels), independent of the bounded neighbourhood size.
function extrema(
  input: Float32Array,
  w: number,
  h: number,
  r: number,
  vertical: boolean,
  max: boolean,
) {
  const output = new Float32Array(input.length),
    length = vertical ? h : w,
    lines = vertical ? w : h,
    queue = new Int32Array(length + 2 * r);
  for (let line = 0; line < lines; line++) {
    let head = 0,
      tail = 0;
    const index = (position: number) =>
      vertical
        ? Math.max(0, Math.min(length - 1, position)) * w + line
        : line * w + Math.max(0, Math.min(length - 1, position));
    for (let pos = -r; pos < length + r; pos++) {
      while (head < tail && queue[head] < pos - 2 * r) head++;
      const value = input[index(pos)];
      while (
        head < tail &&
        (max ? input[index(queue[tail - 1])] <= value : input[index(queue[tail - 1])] >= value)
      )
        tail--;
      queue[tail++] = pos;
      const center = pos - r;
      if (center >= 0 && center < length) output[index(center)] = input[index(queue[head])];
    }
  }
  return output;
}
function close(
  input: Float32Array,
  w: number,
  h: number,
  r: number,
  axis?: 'horizontal' | 'vertical',
) {
  let result = input;
  if (axis !== 'vertical') result = extrema(result, w, h, r, false, true);
  if (axis !== 'horizontal') result = extrema(result, w, h, r, true, true);
  if (axis !== 'vertical') result = extrema(result, w, h, r, false, false);
  if (axis !== 'horizontal') result = extrema(result, w, h, r, true, false);
  return result;
}
function cleanComponents(
  values: Float32Array,
  w: number,
  h: number,
  threshold: number,
  minArea: number,
  minAspect: number,
  maxAspect: number,
) {
  const visited = new Uint8Array(values.length),
    queue = new Int32Array(values.length),
    cut = threshold * 255;
  for (let start = 0; start < values.length; start++) {
    if (visited[start] || values[start] <= cut) continue;
    let head = 0,
      tail = 1,
      minX = start % w,
      maxX = minX,
      minY = Math.floor(start / w),
      maxY = minY;
    queue[0] = start;
    visited[start] = 1;
    while (head < tail) {
      const at = queue[head++],
        x = at % w,
        y = Math.floor(at / w);
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
      for (let yy = Math.max(0, y - 1); yy <= Math.min(h - 1, y + 1); yy++)
        for (let xx = Math.max(0, x - 1); xx <= Math.min(w - 1, x + 1); xx++) {
          const next = yy * w + xx;
          if (!visited[next] && values[next] > cut) {
            visited[next] = 1;
            queue[tail++] = next;
          }
        }
    }
    const aspect =
      Math.max(maxX - minX + 1, maxY - minY + 1) / Math.min(maxX - minX + 1, maxY - minY + 1);
    if (tail < minArea || aspect < minAspect || aspect > maxAspect)
      for (let i = 0; i < tail; i++) values[queue[i]] = 0;
  }
  return values;
}
export function localContrast(
  pixels: Uint8ClampedArray,
  w: number,
  h: number,
  radius: number,
  amount: number,
) {
  const luma = gray(pixels),
    stride = w + 1,
    sum = new Float64Array((w + 1) * (h + 1)),
    output = new Uint8ClampedArray(pixels);
  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) {
      row += luma[y * w + x];
      sum[(y + 1) * stride + x + 1] = sum[y * stride + x + 1] + row;
    }
  }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - radius),
        x1 = Math.min(w, x + radius + 1),
        y0 = Math.max(0, y - radius),
        y1 = Math.min(h, y + radius + 1),
        mean =
          (sum[y1 * stride + x1] -
            sum[y0 * stride + x1] -
            sum[y1 * stride + x0] +
            sum[y0 * stride + x0]) /
          ((x1 - x0) * (y1 - y0)),
        i = (y * w + x) * 4,
        delta = (luma[y * w + x] - mean) * amount * 3;
      for (let c = 0; c < 3; c++) output[i + c] = pixels[i + c] + delta;
    }
  return output;
}
export function localizedResponse(
  pixels: Uint8ClampedArray,
  w: number,
  h: number,
  step: PhotoStep,
  threshold: number,
) {
  const luma = gray(pixels),
    r = step.radius ?? (step.tool === 'scratches' ? 3 : 5),
    response = new Float32Array(luma.length);
  if (step.tool === 'dark-marks') {
    const closed = close(luma, w, h, r);
    for (let i = 0; i < response.length; i++) response[i] = Math.max(0, closed[i] - luma[i]);
  } else
    for (const direction of ['vertical', 'horizontal'] as const) {
      if (step.direction && step.direction !== 'both' && step.direction !== direction) continue;
      const closed = close(luma, w, h, r, direction === 'vertical' ? 'horizontal' : 'vertical'),
        candidate = new Float32Array(luma.length);
      for (let i = 0; i < candidate.length; i++) candidate[i] = Math.max(0, closed[i] - luma[i]);
      const length = Math.max(3, r * 2),
        opened = extrema(
          extrema(candidate, w, h, length, direction === 'vertical', false),
          w,
          h,
          length,
          direction === 'vertical',
          true,
        );
      for (let i = 0; i < response.length; i++) response[i] = Math.max(response[i], opened[i]);
    }
  for (let i = 0; i < response.length; i++) if (!pixels[i * 4 + 3]) response[i] = 0;
  return cleanComponents(
    response,
    w,
    h,
    threshold,
    step.minArea ?? 12,
    step.tool === 'scratches' ? 2.5 : 1,
    step.tool === 'dark-marks' ? 4 : Infinity,
  );
}
