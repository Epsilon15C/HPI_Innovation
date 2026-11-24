type Photo = { evidenceId: string; page: number; caption: string };
type Editable = { components: { id: string; observation: string; photos: Photo[] }[] };
/** Changes a draft only. Persisting still requires the report's expected revision. */
export function movePhoto<T extends Editable>(
  content: T,
  evidenceId: string,
  targetId: string,
  caption: string,
  page: number,
): T {
  if (!Number.isInteger(page) || page < 1 || page > 1000) throw new Error('Página fuera de rango');
  if (!content.components.some((c) => c.id === targetId)) throw new Error('Componente inexistente');
  const next = structuredClone(content);
  for (const c of next.components) c.photos = c.photos.filter((p) => p.evidenceId !== evidenceId);
  next.components.find((c) => c.id === targetId)!.photos.push({ evidenceId, page, caption });
  return next;
}
export function appendPhotoObservation<T extends Editable>(content: T, evidenceId: string): T {
  const next = structuredClone(content),
    owner = next.components.find((c) => c.photos.some((p) => p.evidenceId === evidenceId));
  const caption = owner?.photos.find((p) => p.evidenceId === evidenceId)?.caption;
  if (!owner || !caption?.trim()) throw new Error('Falta un comentario asignado');
  owner.observation = [owner.observation, caption].filter(Boolean).join('\n');
  return next;
}
