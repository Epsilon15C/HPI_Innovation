import type { PhotoItem } from '../types/hpi';
import { processImageFile } from '../utils/imageUtils';

export type MediaAssetKind = 'photo' | 'cad_glb';

export interface UploadedMediaAsset {
  assetId: string;
  sha256: string;
  kind: MediaAssetKind;
  mimeType: string;
  filename: string;
  size: number;
  url: string;
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const match = dataUrl.match(/^data:([^;,]+)(;base64)?,(.*)$/s);
  if (!match) {
    throw new Error('Formato de imagen temporal inválido.');
  }
  const mime = match[1];
  const isBase64 = Boolean(match[2]);
  const payload = match[3];
  if (!isBase64) {
    return new Blob([decodeURIComponent(payload)], { type: mime });
  }
  const binary = atob(payload.replace(/\s+/g, ''));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

export async function uploadMediaAsset(
  file: Blob,
  filename: string,
  kind: MediaAssetKind,
): Promise<UploadedMediaAsset> {
  const form = new FormData();
  form.append('kind', kind);
  form.append('file', file, filename);

  const response = await fetch('/api/local/media', {
    method: 'POST',
    credentials: 'same-origin',
    body: form,
  });

  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(body?.error || 'No se pudo subir el archivo binario al servidor local.');
  }
  return body as UploadedMediaAsset;
}

export async function uploadProcessedPhoto(file: File): Promise<PhotoItem> {
  const processed = await processImageFile(file);
  const blob = dataUrlToBlob(processed.dataUrl);
  const uploaded = await uploadMediaAsset(blob, processed.nombre || file.name, 'photo');
  return {
    ...processed,
    assetId: uploaded.assetId,
    sha256: uploaded.sha256,
    mimeType: uploaded.mimeType,
    size: uploaded.size,
    dataUrl: uploaded.url,
  };
}
