export type PhotoRotation = 0 | 90 | 180 | 270;
export function photoDisplayRotation(photo: {
  rotation?: number;
  naturalWidth?: number;
  naturalHeight?: number;
  orientationMode?: string;
}) {
  return photo.orientationMode === 'manual'
    ? normalizeRotation(photo.rotation)
    : bestPhotoRotation(
        photo.naturalWidth || 0,
        photo.naturalHeight || 0,
        normalizeRotation(photo.rotation),
      );
}
export const normalizeRotation = (value: number = 0): PhotoRotation =>
  ((((Math.round((Number.isFinite(value) ? value : 0) / 90) * 90) % 360) + 360) %
    360) as PhotoRotation;
export function bestPhotoRotation(
  width: number,
  height: number,
  current: PhotoRotation = 0,
): PhotoRotation {
  const angle = normalizeRotation(current);
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0)
    return angle;
  const w = angle % 180 ? height : width,
    h = angle % 180 ? width : height;
  const area = (a: number, b: number) => {
    const scale = Math.min(244 / a, 134 / b);
    return a * b * scale * scale;
  };
  return area(h, w) > area(w, h) * 1.000001 ? normalizeRotation(angle + 90) : angle;
}
export function photoImageFrame(
  box: { x: number; y: number; width: number; height: number },
  rotation: number = 0,
) {
  const angle = normalizeRotation(rotation),
    cx = box.x + box.width / 2,
    cy = box.y + box.height / 2,
    width = angle % 180 ? box.height : box.width,
    height = angle % 180 ? box.width : box.height;
  return { x: cx - width / 2, y: cy - height / 2, width, height, rotation: angle, cx, cy };
}
