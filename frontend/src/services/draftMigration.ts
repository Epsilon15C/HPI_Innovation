import type { Evaluation, ComponenteEvaluado } from '../types/hpi';
import { generarPresetComponentes, syncLegacyComponentsMap } from '../utils/hpiRules';
export function migrateDraft(item: any): Evaluation {
  if (
    !item ||
    typeof item !== 'object' ||
    typeof item.id !== 'string' ||
    !item.id ||
    typeof item.ot !== 'string' ||
    typeof item.cliente !== 'string'
  )
    throw Error(
      'La copia anterior del navegador no se puede leer. Conserva sus datos y abre los informes guardados.',
    );
  const tipoCilindro = item.tipoCilindro ?? 'Cilindro hidráulico simple',
    numeroEtapas = item.numeroEtapas ?? 1;
  let comps: ComponenteEvaluado[];
  if (Array.isArray(item.componentesEvaluados))
    comps = item.componentesEvaluados.map((c: any) => {
      if (!c || typeof c.id !== 'string' || !Array.isArray(c.fotos))
        throw Error('La copia anterior tiene un componente ilegible. No se reemplazó.');
      if (c.tipo === 'Kit de sellos' && (c.posicion === 'Conjunto de sellado' || !c.posicion))
        return {
          ...c,
          tipo: 'Sellos y repuestos',
          categoria: 'Principales',
          posicion:
            c.posicion === 'Conjunto de sellado' ? 'Sellos, pernos y repuestos' : c.posicion,
        };
      return c.tipo === 'Sellos y repuestos' && c.categoria !== 'Principales'
        ? { ...c, categoria: 'Principales' }
        : c;
    });
  else if (item.componentes && typeof item.componentes === 'object')
    comps = Object.entries(item.componentes).map(([name, info]: [string, any]) => ({
      id: 'migrated-' + name.toLowerCase().replace(/\s+/g, '-'),
      tipo:
        name === 'Cilindro' ? 'Cilindro / camisa' : name === 'Pistón' ? 'Pistón / émbolo' : name,
      categoria: 'Principales',
      posicion: '',
      fotos: info.fotos || [],
      comentario: info.comentario || '',
      recomendacion: info.recomendacion || '',
    }));
  else comps = generarPresetComponentes(tipoCilindro, numeroEtapas);
  return {
    ...item,
    tipoCilindro,
    numeroEtapas,
    componentesEvaluados: comps,
    componentes: syncLegacyComponentsMap(comps),
  };
}
export function validateDraftList(items: unknown): Evaluation[] {
  if (!Array.isArray(items))
    throw Error('La copia del navegador no contiene una lista de informes.');
  const result = items.map(migrateDraft);
  if (new Set(result.map((r) => r.id)).size !== result.length)
    throw Error('La copia del navegador contiene identidades repetidas. No se reemplazó.');
  return result;
}
export function readLegacyDrafts(storage?: Pick<Storage, 'getItem'>): Evaluation[] {
  if (!storage) return [];
  try {
    const current = storage.getItem('hpi_evaluations_data_v02'),
      previous = current === null ? storage.getItem('hpi_evaluations_data_v01') : null,
      raw = current ?? previous;
    return raw === null ? [] : validateDraftList(JSON.parse(raw));
  } catch (e) {
    if (e instanceof SyntaxError)
      throw Error(
        'La copia anterior del navegador no se pudo leer. Abre los informes guardados o conserva esa copia para recuperarla.',
      );
    throw e;
  }
}
