import { createHash } from 'node:crypto';
export type Measurement = {
  label: string;
  value: string | number | null;
  unit: string | null;
  criterion: string | null;
};
export type Component = {
  id: string;
  name: string;
  observation: string;
  recommendation: string;
  plannedWork: string;
  completedWork: string;
  measurements: Measurement[];
  photos: { evidenceId: string; page: number; caption: string }[];
};
export type Content = {
  title: string;
  reportType: 'evaluacion' | 'reparacion';
  chart: 'ninguno' | 'lecturas';
  header: Record<string, string | null>;
  components: Component[];
  conclusions: string;
  notes: string;
};
const text = (v: unknown, max = 100000): v is string => typeof v === 'string' && v.length <= max;
const object = (v: unknown): v is Record<string, any> =>
  !!v && typeof v === 'object' && !Array.isArray(v);
export function validateContent(v: unknown): Content {
  if (
    !object(v) ||
    !text(v.title, 250) ||
    !['evaluacion', 'reparacion'].includes(v.reportType) ||
    !['ninguno', 'lecturas'].includes(v.chart) ||
    !object(v.header) ||
    !Array.isArray(v.components) ||
    v.components.length > 100 ||
    !text(v.conclusions) ||
    !text(v.notes)
  )
    throw new Error('Contenido del informe inválido');
  if (Object.entries(v.header).some(([k, x]) => !text(k, 80) || (x !== null && !text(x, 2000))))
    throw new Error('Cabecera inválida');
  const ids = new Set();
  for (const c of v.components) {
    if (
      !object(c) ||
      !text(c.id, 100) ||
      !c.id ||
      ids.has(c.id) ||
      !text(c.name, 250) ||
      !c.name.trim() ||
      !['observation', 'recommendation', 'plannedWork', 'completedWork'].every((k) => text(c[k])) ||
      !Array.isArray(c.measurements) ||
      c.measurements.length > 500 ||
      !Array.isArray(c.photos) ||
      c.photos.length > 200
    )
      throw new Error('Componente inválido o repetido');
    ids.add(c.id);
    for (const m of c.measurements) {
      if (
        !object(m) ||
        !text(m.label, 250) ||
        !(
          m.value === null ||
          text(m.value, 250) ||
          (typeof m.value === 'number' && Number.isFinite(m.value))
        ) ||
        !(m.unit === null || text(m.unit, 80)) ||
        !(m.criterion === null || text(m.criterion, 1000))
      )
        throw new Error('Medición inválida');
      if (v.chart === 'lecturas' && m.value !== null && m.value !== '' && !m.unit?.trim())
        throw new Error('El gráfico necesita unidad explícita para cada lectura');
    }
    for (const p of c.photos)
      if (
        !object(p) ||
        !text(p.evidenceId, 100) ||
        !Number.isInteger(p.page) ||
        p.page < 1 ||
        p.page > 1000 ||
        !text(p.caption, 2000)
      )
        throw new Error('Posición de foto inválida');
  }
  return v as Content;
}
function canonical(v: any): string {
  if (v === null || typeof v !== 'object') return JSON.stringify(v);
  if (Array.isArray(v)) return '[' + v.map(canonical).join(',') + ']';
  return (
    '{' +
    Object.keys(v)
      .sort()
      .map((k) => JSON.stringify(k) + ':' + canonical(v[k]))
      .join(',') +
    '}'
  );
}
export const snapshotHash = (v: unknown) => createHash('sha256').update(canonical(v)).digest('hex');
const esc = (v: unknown) =>
  String(v ?? 'Sin registro').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );
export function renderReport(
  input: unknown,
  images: { id: string; dataUrl: string }[],
  revision: number,
  sourcePages: { page: number; text: string }[] = [],
  logo?: string,
): string {
  const c = validateContent(input);
  if (images.some((i) => !/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(i.dataUrl)))
    throw new Error('Imagen no incrustada o formato no permitido');
  if (logo && !/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(logo))
    throw new Error('Logo inválido');
  const byId = new Map(images.map((i) => [i.id, i.dataUrl]));
  return `<!doctype html><html lang="es"><meta charset="utf-8"><title>${esc(c.title)}</title><style>body{font:15px Arial;color:#173e47;margin:36px;line-height:1.5}header{border-bottom:5px solid #007e91}h1,h2{color:#145b68}h2{break-after:avoid}pre{white-space:pre-wrap;font:inherit}table{width:100%;border-collapse:collapse}td,th{border:1px solid #c6d8dd;padding:8px;text-align:left}img{max-width:100%;max-height:480px;object-fit:contain}figure{break-inside:avoid}article{break-before:page}small{color:#59656c}.badge{background:#fff2ce;padding:12px}.bar{height:12px;background:#007e91}section{margin:24px 0}@media print{button{display:none}body{margin:12mm}}</style><header>${logo ? `<img src="${logo}" alt="HPI Manufacturing" style="width:180px;height:auto;background:white">` : ''}<p>HPI MANUFACTURING · INFORME LOCAL</p><h1>${esc(c.title)}</h1><p class="badge">PENDIENTE DE APROBACIÓN · Revisión ${revision} · ${esc(c.reportType)}</p></header><h2>Identificación</h2><table>${Object.entries(
    c.header,
  )
    .map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`)
    .join('')}</table>${c.components
    .map((x) => {
      const units = new Set(
        x.measurements.filter((m) => m.value !== null && m.value !== '').map((m) => m.unit),
      );
      const numeric = x.measurements.filter(
        (m) =>
          m.value !== null &&
          m.value !== '' &&
          Number.isFinite(Number(m.value)) &&
          Number(m.value) >= 0,
      );
      const max = Math.max(1, ...numeric.map((m) => Number(m.value)));
      return `<article><h2>${esc(x.name)}</h2>${[
        ['Observación', x.observation],
        ['Recomendación', x.recommendation],
        ['Trabajo propuesto', x.plannedWork],
        ['Trabajo realizado declarado', x.completedWork],
      ]
        .map(([l, t]) => `<h3>${l}</h3><pre>${esc(t || 'Sin registro')}</pre>`)
        .join(
          '',
        )}<table><tr><th>Medición</th><th>Lectura literal</th><th>Unidad</th><th>Criterio registrado</th></tr>${x.measurements.map((m) => `<tr><td>${esc(m.label)}</td><td>${esc(m.value)}</td><td>${esc(m.unit)}</td><td>${esc(m.criterion)}</td></tr>`).join('')}</table>${c.chart === 'lecturas' && numeric.length && units.size === 1 ? `<h3>Lecturas · ${esc([...units][0])}</h3><small>Escala desde cero; sin dictamen de conformidad.</small>${numeric.map((m) => `<p>${esc(m.label)}: ${esc(m.value)} ${esc(m.unit)}</p><div class="bar" style="width:${Math.max(0, (Number(m.value) / max) * 100)}%"></div>`).join('')}` : ''}${x.photos
        .slice()
        .sort((a, b) => a.page - b.page)
        .map(
          (p, i, photos) =>
            `<figure style="${i > 0 && photos[i - 1].page !== p.page ? 'break-before:page' : ''}">${byId.has(p.evidenceId) ? `<img src="${byId.get(p.evidenceId)}" alt="Evidencia">` : '<p>Imagen sin registro</p>'}<figcaption>Página propuesta ${p.page} · ${esc(p.caption)}</figcaption></figure>`,
        )
        .join('')}</article>`;
    })
    .join(
      '',
    )}<article><h2>Conclusiones</h2><pre>${esc(c.conclusions || 'Sin registro')}</pre><h2>Notas</h2><pre>${esc(c.notes || 'Sin registro')}</pre></article>${sourcePages.length ? `<article><h2>Anexo: texto extraído de la fuente</h2><p>Transcripción automática no validada; consultar PDF original.</p>${sourcePages.map((p) => `<h3>Página ${p.page}</h3><pre>${esc(p.text)}</pre>`).join('')}</article>` : ''}</html>`;
}
