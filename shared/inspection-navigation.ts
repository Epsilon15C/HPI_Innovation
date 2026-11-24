export function inspectionNavigation<T extends { partId: string; pointId?: string }>(
  references: T[],
  partId: string,
  pointId: string,
) {
  const exact = references.findIndex(
    (reference) =>
      reference.partId === partId && (pointId ? reference.pointId === pointId : !reference.pointId),
  );
  const index =
    exact >= 0 ? exact : references.findIndex((reference) => reference.partId === partId);
  return {
    index,
    total: references.length,
    previous: index > 0 ? references[index - 1] : null,
    next: references[index + 1] || null,
  };
}
