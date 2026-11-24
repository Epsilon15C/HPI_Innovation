/** Playback identity uses the actual delivered document, never its generic projection id. */
export const studioEntryDuration = 1800;
export const studioEntrySeparation = 42;
export function studioEntryKey(report: {
  id?: string;
  documentCode?: string;
  savedRevision?: number;
  revision?: number;
  ot?: string;
}) {
  return JSON.stringify([
    report.documentCode || report.id || '',
    report.savedRevision ?? report.revision ?? 0,
    report.ot || '',
  ]);
}
export function studioEntryPolicy({
  seen,
  replay,
  reduced,
  active,
}: {
  seen: boolean;
  replay: number;
  reduced: boolean;
  active: boolean;
}) {
  return !reduced && active && (!seen || replay > 0);
}
