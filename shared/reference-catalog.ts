export type CatalogKind =
  | 'marca'
  | 'modelo_componente'
  | 'modelo_maquina'
  | 'descripcion_componente'
  | 'descripcion_maquina'
  | 'aplicacion';
export type CatalogEntry = {
  id: string;
  revision?: number;
  kind: CatalogKind;
  value: string;
  normalized: string;
  brand: string;
  brandKey: string;
  occurrences: number;
  sourceOts: string[];
  origin: 'informes' | 'manual';
};
export const normalizeReference = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLocaleLowerCase('es');
export const catalogBindings: Record<
  string,
  { kind: CatalogKind; brandField?: 'marca' | 'maquinaMarca' }
> = {
  marca: { kind: 'marca' },
  maquinaMarca: { kind: 'marca' },
  modelo: { kind: 'modelo_componente', brandField: 'marca' },
  maquinaModelo: { kind: 'modelo_maquina', brandField: 'maquinaMarca' },
  descripcion: { kind: 'descripcion_componente' },
  maquinaDescripcion: { kind: 'descripcion_maquina' },
  aplicacion: { kind: 'aplicacion' },
};
export function referenceOptions(
  entries: CatalogEntry[],
  kind: CatalogKind,
  query: string,
  brand = '',
) {
  const tokens = normalizeReference(query).split(' ').filter(Boolean),
    brandKey = normalizeReference(brand);
  return entries
    .filter(
      (entry) =>
        entry.kind === kind &&
        (!kind.startsWith('modelo_') ||
          !brandKey ||
          !entry.brandKey ||
          entry.brandKey === brandKey) &&
        tokens.every((token) => normalizeReference(entry.value).includes(token)),
    )
    .sort((a, b) => b.occurrences - a.occurrences || a.value.localeCompare(b.value, 'es'));
}
