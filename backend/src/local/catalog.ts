export const catalogKinds = [
  'marca',
  'modelo_componente',
  'modelo_maquina',
  'descripcion_componente',
  'descripcion_maquina',
  'aplicacion',
] as const;
export type CatalogKind = (typeof catalogKinds)[number];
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
export function catalogFromOrders(
  orders: {
    code: string;
    header: Record<string, string>;
    header_sources?: Record<string, { text: string }>;
  }[],
) {
  const fields: { key: string; kind: CatalogKind; brand?: string }[] = [
    { key: 'marca', kind: 'marca' },
    { key: 'maquinaMarca', kind: 'marca' },
    { key: 'modelo', kind: 'modelo_componente', brand: 'marca' },
    { key: 'maquinaModelo', kind: 'modelo_maquina', brand: 'maquinaMarca' },
    { key: 'descripcion', kind: 'descripcion_componente' },
    { key: 'maquinaDescripcion', kind: 'descripcion_maquina' },
    { key: 'aplicacion', kind: 'aplicacion' },
  ];
  const values = new Map<
    string,
    {
      kind: CatalogKind;
      value: string;
      normalized: string;
      brand: string;
      brandKey: string;
      sourceOts: Set<string>;
      variants: Map<string, number>;
    }
  >();
  for (const order of orders)
    for (const field of fields) {
      const text = order.header_sources?.[field.key]?.text || order.header[field.key] || '',
        value = cleanCatalog(text);
      if (!usableCatalog(value)) continue;
      const rawBrand = field.brand
          ? order.header_sources?.[field.brand]?.text || order.header[field.brand] || ''
          : '',
        brand = usableCatalog(rawBrand) ? cleanCatalog(rawBrand) : '',
        normalized = normalizeCatalog(value),
        brandKey = normalizeCatalog(brand),
        key = JSON.stringify([field.kind, normalized, brandKey]);
      let entry = values.get(key);
      if (!entry) {
        entry = {
          kind: field.kind,
          value,
          normalized,
          brand,
          brandKey,
          sourceOts: new Set(),
          variants: new Map(),
        };
        values.set(key, entry);
      }
      entry.sourceOts.add(order.code);
      entry.variants.set(value, (entry.variants.get(value) || 0) + 1);
    }
  return [...values.values()].map((entry) => ({
    kind: entry.kind,
    value: [...entry.variants].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'es'))[0][0],
    normalized: entry.normalized,
    brand: entry.brand,
    brandKey: entry.brandKey,
    occurrences: entry.sourceOts.size,
    sourceOts: [...entry.sourceOts].sort(),
  }));
}
