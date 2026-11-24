import type { ComponentProps } from 'react';
import { deferredComponent, DeferredNotice } from './DeferredFeature';
export const DeferredPhotoInspection = deferredComponent<
  ComponentProps<typeof import('./PhotoInspection').PhotoInspection>
>(
  () => import('./PhotoInspection').then((m) => ({ default: m.PhotoInspection })),
  (props, failed, retry) => (
    <DeferredNotice
      name="la fotografía"
      failed={failed}
      retry={retry}
      onClose={props.onClose}
      closeLabel="Cerrar fotografía"
    />
  ),
);
