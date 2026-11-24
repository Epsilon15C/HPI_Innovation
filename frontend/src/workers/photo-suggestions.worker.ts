import {
  describePhoto,
  rankPhotoSuggestions,
  type SuggestionPool,
} from '../../../shared/photo-suggestions';
import type { PhotoPixels, PhotoRecipe } from '../../../shared/photo-inspection';
type Job = { id: number; source: PhotoPixels; roi?: PhotoRecipe['roi']; pool: SuggestionPool };
const worker = self as unknown as {
  onmessage: ((event: MessageEvent<Job>) => void) | null;
  postMessage: (value: unknown) => void;
};
worker.onmessage = ({ data: job }) => {
  try {
    worker.postMessage({
      id: job.id,
      suggestions: rankPhotoSuggestions(describePhoto(job.source, job.roi), job.pool, !!job.roi),
    });
  } catch {
    worker.postMessage({ id: job.id, error: 'Sugerencias no disponibles.' });
  }
};
