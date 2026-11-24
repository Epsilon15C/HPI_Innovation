type Photo = { id: string; nombre: string; dataUrl: string };
export type ClientPhotoEntry<P extends Photo = Photo> = {
  key: string;
  componentId: string;
  componentLabel: string;
  photo: P;
};
export function clientReportPhotos<P extends Photo>(report: {
  recepcionFoto?: P | null;
  componentesEvaluados: { id: string; tipo: string; posicion?: string; fotos: P[] }[];
}): ClientPhotoEntry<P>[] {
  const entries: ClientPhotoEntry<P>[] = report.recepcionFoto
    ? [
        {
          key: 'arrival:' + report.recepcionFoto.id,
          componentId: 'arrival',
          componentLabel: 'Llegada',
          photo: report.recepcionFoto,
        },
      ]
    : [];
  for (const component of report.componentesEvaluados)
    for (const [index, photo] of component.fotos.entries())
      entries.push({
        key: component.id + ':' + photo.id + ':' + index,
        componentId: component.id,
        componentLabel: [component.tipo, component.posicion].filter(Boolean).join(' · '),
        photo,
      });
  return entries;
}
export function clientReportCover<P extends Photo>(
  photos: ClientPhotoEntry<P>[],
): ClientPhotoEntry<P> | null {
  return photos.find((entry) => entry.componentId === 'arrival') || photos[0] || null;
}
export function selectClientPhotos<P extends Photo>(
  photos: ClientPhotoEntry<P>[],
  componentId: string,
): ClientPhotoEntry<P>[] {
  return componentId ? photos.filter((entry) => entry.componentId === componentId) : photos;
}
