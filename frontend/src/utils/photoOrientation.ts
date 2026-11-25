import type { PhotoItem, Evaluation } from '../types/hpi';
import { bestPhotoRotation } from '../../../shared/photo-presentation';
export async function orientPhoto(photo: PhotoItem, forceAuto = false): Promise<PhotoItem> {
  let width = photo.naturalWidth,
    height = photo.naturalHeight;
  if (!width || !height) {
    const size = await new Promise<{ width: number; height: number }>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
      image.onerror = () => reject(new Error('No se pudo leer ' + photo.nombre));
      image.src = photo.dataUrl;
    });
    width = size.width;
    height = size.height;
  }
  const orientationMode = forceAuto ? 'auto' : photo.orientationMode || 'auto';
  return {
    ...photo,
    naturalWidth: width,
    naturalHeight: height,
    orientationMode,
    rotation:
      orientationMode === 'manual'
        ? photo.rotation || 0
        : bestPhotoRotation(width, height, photo.rotation || 0),
  };
}
export async function prepareReportPhotos(report: Evaluation): Promise<Evaluation> {
  const safe = async <T extends PhotoItem>(photo: T): Promise<T> => {
    try {
      return { ...photo, ...(await orientPhoto(photo)) };
    } catch {
      return photo;
    }
  };
  return {
    ...report,
    recepcionFoto: report.recepcionFoto ? await safe(report.recepcionFoto) : null,
    componentesEvaluados: await Promise.all(
      report.componentesEvaluados.map(async (component) => ({
        ...component,
        fotos: await Promise.all(component.fotos.map(safe)),
      })),
    ),
    ...(report.galeriaFotos
      ? { galeriaFotos: await Promise.all(report.galeriaFotos.map(safe)) }
      : {}),
  };
}
