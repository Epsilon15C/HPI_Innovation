import { PhotoItem } from '../types/hpi';
import { bestPhotoRotation } from '../../../shared/photo-presentation';

/**
 * Conserva JPEG/PNG pequeños sin recomprimir. Los demás usan la optimización
 * acotada existente para no aumentar el uso del almacenamiento del navegador.
 */
export async function processImageFile(file: File): Promise<PhotoItem> {
  if (
    !file.type.startsWith('image/') &&
    !(file.type === '' && /\.(jpe?g|png|webp|gif|bmp|avif)$/i.test(file.name))
  ) {
    throw new Error('Selecciona una imagen JPG, PNG u otro formato de imagen compatible.');
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    let img: HTMLImageElement | undefined,
      settled = false;
    const finish = (error?: Error, value?: PhotoItem) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reader.onload = null;
      reader.onerror = null;
      reader.onabort = null;
      if (reader.readyState === 1) reader.abort();
      if (img) {
        img.onload = null;
        img.onerror = null;
        img.src = '';
      }
      if (error) reject(error);
      else resolve(value!);
    };
    const timer = setTimeout(
      () =>
        finish(new Error('La imagen tardó demasiado en cargar. Intenta seleccionarla otra vez.')),
      20000,
    );
    reader.onload = (event) => {
      try {
        img = new Image();
        img.onload = () => {
          try {
            if (!img!.naturalWidth || !img!.naturalHeight)
              throw new Error('Dimensiones de imagen inválidas.');
            const originalDataUrl = String(event.target?.result || '');
            if (
              file.size <= 512 * 1024 &&
              img!.naturalWidth * img!.naturalHeight <= 16_000_000 &&
              /^data:image\/(jpeg|png);base64,/.test(originalDataUrl)
            ) {
              finish(undefined, {
                id: 'img-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7),
                nombre: file.name,
                dataUrl: originalDataUrl,
                naturalWidth: img!.naturalWidth,
                naturalHeight: img!.naturalHeight,
                orientationMode: 'auto',
                rotation: bestPhotoRotation(img!.naturalWidth, img!.naturalHeight),
              });
              return;
            }
            const MAX_DIM = 900;
            let width = img!.naturalWidth;
            let height = img!.naturalHeight;

            if (width > height) {
              if (width > MAX_DIM) {
                height = Math.max(1, Math.round((height * MAX_DIM) / width));
                width = MAX_DIM;
              }
            } else {
              if (height > MAX_DIM) {
                width = Math.max(1, Math.round((width * MAX_DIM) / height));
                height = MAX_DIM;
              }
            }

            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;

            const ctx = canvas.getContext('2d');
            if (!ctx) throw new Error('No se pudo preparar la imagen.');

            ctx.drawImage(img!, 0, 0, Math.max(1, width), Math.max(1, height));
            const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.75);
            if (!compressedDataUrl.startsWith('data:image/jpeg'))
              throw new Error('No se pudo comprimir la imagen.');

            finish(undefined, {
              id: 'img-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7),
              nombre: file.name,
              dataUrl: compressedDataUrl,
              naturalWidth: width,
              naturalHeight: height,
              orientationMode: 'auto',
              rotation: bestPhotoRotation(width, height),
            });
          } catch {
            finish(
              new Error(
                'No se pudo procesar la imagen. Intenta con otra foto o vuelve a seleccionarla.',
              ),
            );
          }
        };

        img.onerror = () => {
          finish(
            new Error('No se pudo leer la imagen. Selecciona un JPG, PNG o formato compatible.'),
          );
        };

        img.src = String(event.target?.result || '');
      } catch {
        finish(new Error('No se pudo abrir la imagen seleccionada.'));
      }
    };

    reader.onerror = () => {
      finish(
        new Error('No se pudo leer el archivo desde el disco. Intenta seleccionarlo otra vez.'),
      );
    };
    reader.onabort = () =>
      finish(new Error('La lectura de la imagen fue cancelada. Puedes volver a cargarla.'));
    try {
      reader.readAsDataURL(file);
    } catch {
      finish(new Error('No se pudo abrir el archivo de imagen.'));
    }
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
