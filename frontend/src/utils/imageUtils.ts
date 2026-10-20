import { PhotoItem } from '../types/hpi';
import {bestPhotoRotation} from '../../../shared/photo-presentation';

/**
 * Procesa y optimiza una imagen cargada por el usuario.
 * Redimensiona a un ancho/alto máximo de 900px y comprime en JPEG (calidad 0.75)
 * para asegurar previsualización nítida sin exceder la cuota de localStorage.
 */
export async function processImageFile(file: File): Promise<PhotoItem> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = event => {
      const img = new Image();
      img.onload = () => {
        const MAX_DIM = 900;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_DIM) {
            height = Math.round((height * MAX_DIM) / width);
            width = MAX_DIM;
          }
        } else {
          if (height > MAX_DIM) {
            width = Math.round((width * MAX_DIM) / height);
            height = MAX_DIM;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          // Fallback a la dataUrl original si no hay contexto canvas
          resolve({
            id: 'img-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7),
            nombre: file.name,
            dataUrl: String(event.target?.result || ''),naturalWidth:img.naturalWidth,naturalHeight:img.naturalHeight,orientationMode:'auto',rotation:bestPhotoRotation(img.naturalWidth,img.naturalHeight)
          });
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.75);

        resolve({
          id: 'img-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7),
          nombre: file.name,
          dataUrl: compressedDataUrl,naturalWidth:width,naturalHeight:height,orientationMode:'auto',rotation:bestPhotoRotation(width,height)
        });
      };

      img.onerror = () => {
        reject(new Error('No se pudo decodificar la imagen seleccionada.'));
      };

      img.src = String(event.target?.result || '');
    };

    reader.onerror = () => {
      reject(new Error('Error al leer el archivo desde el disco.'));
    };

    reader.readAsDataURL(file);
  });
}

/**
 * Genera un Data URL SVG representativo para los datos demo.
 */
export function createDemoSvgPhoto(title: string, subtitle = 'Inspección HPI'): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="260" viewBox="0 0 400 260">
    <rect width="100%" height="100%" fill="#e6f2f4"/>
    <rect x="15" y="15" width="370" height="230" rx="8" fill="#ffffff" stroke="#c2dfe4" stroke-width="2"/>
    <circle cx="200" cy="105" r="38" fill="#1b6073" opacity="0.12"/>
    <path d="M185 105 L215 105 M200 90 L200 120" stroke="#176f81" stroke-width="3" stroke-linecap="round"/>
    <text x="200" y="165" font-family="Arial, sans-serif" font-size="14" font-weight="bold" fill="#173645" text-anchor="middle">${title}</text>
    <text x="200" y="188" font-family="Arial, sans-serif" font-size="11" fill="#71909d" text-anchor="middle">${subtitle}</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
