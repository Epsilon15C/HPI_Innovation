export const normalizeCatalog = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLocaleLowerCase('es');

export const cleanCatalog = (value: string) => value.trim().replace(/\s+/g, ' ');

export function usableCatalog(value: string) {
  return (
    !!value &&
    value.length <= 250 &&
    !['-', '—', 'n/a', 'sin datos', 'no informado'].includes(normalizeCatalog(value))
  );
}
