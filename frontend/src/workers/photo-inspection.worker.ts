import {
  applyPhotoRecipe,
  type PhotoPixels,
  type PhotoRecipe,
} from '../../../shared/photo-inspection';
type Job = { id: number; source: PhotoPixels; recipe: PhotoRecipe };
const worker = self as unknown as {
  onmessage: ((event: MessageEvent<Job>) => void) | null;
  postMessage: (value: unknown, transfer?: Transferable[]) => void;
};
worker.onmessage = ({ data: job }) => {
  try {
    const result = applyPhotoRecipe(job.source, job.recipe);
    worker.postMessage({ id: job.id, result }, [result.data.buffer]);
  } catch (error) {
    worker.postMessage({
      id: job.id,
      error: error instanceof Error ? error.message : 'No se pudo aplicar el realce',
    });
  }
};
