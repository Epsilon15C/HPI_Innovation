import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';
import './workspace.css';
import type { Content, Component, Summary, Report } from './types';
import { LivePreview } from './LivePreview';
import { ImageEditor } from './ImageEditor';
import { workOrderName } from '../../../shared/work-order-name';
const fresh = (): Content => ({
  title: 'Informe de evaluación',
  reportType: 'evaluacion',
  chart: 'ninguno',
  header: {
    ot: '',
    cliente: '',
    component_description: '',
    component_model: '',
    component_serial: '',
    part_number: '',
  },
  components: [component()],
  conclusions: '',
  notes: '',
});
const component = (): Component => ({
  id: crypto.randomUUID(),
  name: 'Nuevo componente',
  observation: '',
  recommendation: '',
  plannedWork: '',
  completedWork: '',
  measurements: [],
  photos: [],
});
async function api(path: string, options: RequestInit = {}) {
  const r = await fetch('/api/local' + path, {
    ...options,
    headers:
      options.body instanceof FormData
        ? {}
        : { 'Content-Type': 'application/json', ...options.headers },
  });
  const d = await r.json();
  if (!r.ok) throw new Error(d.error || 'No se completó la operación');
  return d;
}
const labels: Record<string, string> = {
  ot: 'Orden de trabajo',
  cliente: 'Cliente',
  fecha_original: 'Fecha de evaluación original',
  formato_origen: 'Formato de origen',
  component_description: 'Descripción del componente',
  component_brand: 'Marca del componente',
  component_model: 'Modelo del componente',
  component_serial: 'Serie del componente',
  part_number: 'Número de parte',
  component_hours: 'Horas de trabajo',
  application: 'Aplicación',
  machine_description: 'Descripción de máquina',
  machine_brand: 'Marca de máquina',
  machine_model: 'Modelo de máquina',
  machine_serial: 'Serie de máquina',
  machine_hours: 'Horómetro',
  origen_datos: 'Sistema de origen declarado',
  referencia_externa: 'Referencia externa',
  modo_entrada: 'Modo de entrada',
};
function App() {
  const [list, setList] = useState<Summary[]>([]),
    [report, setReport] = useState<Report | null>(null),
    [search, setSearch] = useState(''),
    [step, setStep] = useState(0),
    [message, setMessage] = useState(''),
    [error, setError] = useState(''),
    [dirty, setDirty] = useState(false),
    [busy, setBusy] = useState(false),
    [active, setActive] = useState(0),
    [photoLimit, setPhotoLimit] = useState(12);
  const [focusedImage, setFocusedImage] = useState<string | null>(null),
    [previewOpen, setPreviewOpen] = useState(false),
    [showResources, setShowResources] = useState(false);
  const refresh = async () => setList(await api('/reports'));
  useEffect(() => {
    refresh().catch((e) => setError(e.message));
  }, []);
  useEffect(() => {
    const f = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', f);
    return () => window.removeEventListener('beforeunload', f);
  }, [dirty]);
  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await fn();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  const load = async (id: string) => {
    if (dirty && !window.confirm('Hay cambios sin guardar. ¿Descartarlos y abrir otro informe?'))
      return;
    await run(async () => {
      setReport(await api('/reports/' + id));
      setDirty(false);
      setActive(0);
      setPhotoLimit(12);
    });
  };
  const change = (fn: (c: Content) => void) => {
    if (!report || busy) return;
    const c = structuredClone(report.content);
    fn(c);
    setReport({ ...report, content: c });
    setDirty(true);
    setMessage('');
  };
  const editComponent = (fn: (c: Component) => void) => change((c) => fn(c.components[active]));
  const save = async () => {
    if (!report) return;
    await run(async () => {
      await api('/reports/' + report.id, {
        method: 'PUT',
        body: JSON.stringify({ expectedRevision: report.revision, content: report.content }),
      });
      setReport(await api('/reports/' + report.id));
      setDirty(false);
      setMessage('Cambios guardados en la base local.');
      await refresh();
    });
  };
  const create = async () => {
    if (dirty && !window.confirm('Hay cambios sin guardar. ¿Descartarlos?')) return;
    const ot = window.prompt('Número de la nueva OT');
    if (!ot?.trim()) return;
    await run(async () => {
      const c = fresh();
      c.header.ot = ot;
      c.title = 'Informe de evaluación · OT ' + ot;
      const r = await api('/reports', { method: 'POST', body: JSON.stringify({ ot, content: c }) });
      setReport(await api('/reports/' + r.id));
      setStep(0);
      setActive(0);
      setDirty(false);
      await refresh();
    });
  };
  const exportReport = async () => {
    if (!report) return;
    await run(async () => {
      await api('/reports/' + report.id + '/exports', {
        method: 'POST',
        body: JSON.stringify({ expectedRevision: report.revision }),
      });
      setReport(await api('/reports/' + report.id));
      setMessage('Exportación conservada. Pendiente de aprobación.');
      await refresh();
    });
  };
  const upload = async (file?: File) => {
    if (!file || !report) return;
    await run(async () => {
      const f = new FormData();
      f.append('image', file);
      await api('/reports/' + report.id + '/images', { method: 'POST', body: f });
      const updated = await api('/reports/' + report.id);
      setReport({ ...updated, content: report.content });
      setMessage('Imagen cargada. Asígnala a un componente y guarda el informe.');
    });
  };
  const importMapped = async (file?: File) => {
    if (!file) return;
    if (dirty && !window.confirm('Hay cambios sin guardar. ¿Descartarlos para importar?')) return;
    await run(async () => {
      if (file.size > 5 * 1024 * 1024) throw new Error('JSON demasiado grande');
      const payload = JSON.parse(await file.text());
      const imported = await api('/imports', { method: 'POST', body: JSON.stringify(payload) });
      setReport(await api('/reports/' + imported.id));
      setDirty(false);
      setActive(0);
      setStep(0);
      await refresh();
      setMessage(
        imported.created
          ? 'Datos importados. Revisa las piezas y añade las imágenes.'
          : 'Esta referencia ya estaba importada; se abrió su informe.',
      );
    });
  };
  const c = report?.content,
    part = c?.components[active],
    tabs = [
      'Datos de la OT',
      'Componentes y fotos',
      'Formato y cierre',
      'Exportar',
      'Fuente original',
    ];
  return (
    <div className="app">
      <aside>
        <div className="brand">
          <img src="/brand/hpi-logo.png" alt="HPI Manufacturing" />
          <span>INFORMES / LOCAL</span>
        </div>
        <button className="primary" onClick={create} disabled={busy}>
          + Nuevo informe
        </button>
        <label className="import-button">
          Importar datos JSON
          <input
            type="file"
            accept="application/json,.json"
            onChange={(e) => {
              importMapped(e.target.files?.[0]);
              e.target.value = '';
            }}
            disabled={busy}
          />
        </label>
        <label className="search">
          Buscar OT o cliente
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Ej. 2321"
          />
        </label>
        <div className="report-list">
          {list
            .filter((r) =>
              (r.ot + ' ' + r.client + ' ' + r.title).toLowerCase().includes(search.toLowerCase()),
            )
            .map((r) => (
              <button
                key={r.id}
                className={r.id === report?.id ? 'report selected' : 'report'}
                onClick={() => load(r.id)}
                disabled={busy}
              >
                <strong>OT {r.ot}</strong>
                <span>{r.client || 'Cliente por registrar'}</span>
                <small>
                  {r.status === 'borrador' ? 'Borrador' : 'Pendiente de aprobación'} · v{r.revision}
                </small>
              </button>
            ))}
        </div>
        <div className="aside-foot">
          {list.length} informes · Datos locales
          <br />
          100% Local · ERP pendiente
        </div>
      </aside>
      <div className={report ? 'workspace with-preview' : 'workspace'}>
        <main aria-busy={busy}>
          <header>
            <div>
              <p className="eyebrow">ESPACIO DE TRABAJO HPI</p>
              <h1>{report ? 'OT ' + report.ot : 'Informes técnicos'}</h1>
              <p>
                {report
                  ? report.content.title
                  : 'Datos, evidencia y documentos en un solo recorrido.'}
              </p>
            </div>
            <div className="pill">● Entorno local</div>
          </header>
          {error && (
            <div role="alert" className="alert error">
              {error}
            </div>
          )}
          {message && (
            <div role="status" className="alert success">
              {message}
            </div>
          )}
          {!report ? (
            <section className="welcome">
              <p className="eyebrow">BASE INICIAL</p>
              <h2>
                Del informe original
                <br />a un borrador revisable.
              </h2>
              <p>
                Selecciona una OT para consultar el texto y las imágenes de origen. Completa los
                componentes, conserva las lecturas y prepara una exportación para revisión.
              </p>
              <div className="stats">
                <div>
                  <b>{list.length}</b>
                  <span>informes disponibles</span>
                </div>
                <div>
                  <b>5 pasos</b>
                  <span>desde los datos hasta la exportación</span>
                </div>
              </div>
              <div className="notice">
                Las extracciones y las imágenes están pendientes de revisión. Los borradores locales
                no sustituyen al informe oficial ni confirman trabajos realizados.
              </div>
              <a href="/api/local/corpus" target="_blank">
                Consultar JSON de detalles para evaluación futura ↗
              </a>
            </section>
          ) : (
            <>
              <nav className="steps">
                {tabs.map((t, i) => (
                  <button key={t} className={step === i ? 'on' : ''} onClick={() => setStep(i)}>
                    <span>{i + 1}</span>
                    {t}
                  </button>
                ))}
              </nav>
              <div className="toolbar">
                <span className="status">
                  {report.status === 'borrador' ? 'Borrador' : 'Pendiente de aprobación'} · Revisión{' '}
                  {report.revision}
                  {dirty ? ' · Cambios sin guardar' : ''}
                </span>
                <button onClick={() => setPreviewOpen(true)}>Vista previa</button>
                <button onClick={() => load(report.id)} disabled={busy}>
                  Recargar
                </button>
                <button className="primary" onClick={save} disabled={busy || !dirty}>
                  {busy ? 'Procesando…' : 'Guardar cambios'}
                </button>
              </div>
              {step === 0 && c && (
                <section>
                  <h2>Datos de la OT y del equipo</h2>
                  <p className="muted">
                    Campos detectados del informe; confirmar antes de exportar. Una casilla vacía
                    significa sin registro.
                  </p>
                  <label>
                    Nombre de la OT
                    <input
                      value={
                        workOrderName({
                          name: c.header.nombre_ot,
                          ot: report.ot,
                          component: c.header.component_description,
                          model: c.header.component_model,
                          fileName: report.source?.filename,
                        }).value
                      }
                      onChange={(e) =>
                        change((c) => {
                          c.header.nombre_ot = e.target.value;
                        })
                      }
                    />
                    <small>
                      {c.header.nombre_ot
                        ? 'Nombre registrado'
                        : 'Nombre sugerido desde datos disponibles; no es un nombre confirmado del origen'}
                    </small>
                  </label>
                  <label>
                    Título del informe
                    <input
                      value={c.title}
                      onChange={(e) =>
                        change((c) => {
                          c.title = e.target.value;
                        })
                      }
                    />
                  </label>
                  <div className="fields">
                    {Object.entries(c.header)
                      .filter(([k]) => k !== 'nombre_ot')
                      .map(([k, v]) => (
                        <label key={k}>
                          {labels[k] || k}
                          <input
                            value={v ?? ''}
                            disabled={k === 'ot'}
                            onChange={(e) =>
                              change((c) => {
                                c.header[k] = e.target.value || null;
                              })
                            }
                          />
                        </label>
                      ))}
                  </div>
                  {report.source && (
                    <div className="notice">
                      Origen: {report.source.filename}
                      <br />
                      OT detectada en cabecera: {report.source.metadata.ot_header ||
                        'Sin registro'}{' '}
                      · OT en nombre: {report.source.metadata.ot_filename || 'Sin registro'}
                      {report.source.metadata.ot_agrees === false && (
                        <strong> · Discrepancia: revisar</strong>
                      )}
                      <br />
                      Fecha interpretada: {report.source.metadata.evaluation_date || 'No detectada'}
                      {report.source.metadata.date_year_assumed_20xx &&
                        ' · Año interpretado como 20xx'}
                    </div>
                  )}
                </section>
              )}
              {step === 1 && c && (
                <section>
                  <div className="section-title">
                    <div>
                      <h2>Componentes y evidencia</h2>
                      <p className="muted">Separa lo observado, lo recomendado y lo realizado.</p>
                    </div>
                    <button
                      onClick={() => {
                        change((c) => {
                          c.components.push(component());
                        });
                        setActive(c.components.length);
                      }}
                    >
                      + Componente
                    </button>
                  </div>
                  <div className="component-tabs">
                    {c.components.map((x, i) => (
                      <button
                        key={x.id}
                        className={active === i ? 'on' : ''}
                        onClick={() => {
                          setActive(i);
                          setPhotoLimit(12);
                        }}
                      >
                        {x.name}
                      </button>
                    ))}
                  </div>
                  {part && (
                    <>
                      <label>
                        Nombre del componente
                        <input
                          value={part.name}
                          onChange={(e) =>
                            editComponent((c) => {
                              c.name = e.target.value;
                            })
                          }
                        />
                      </label>
                      <div className="fields">
                        {(
                          ['observation', 'recommendation', 'plannedWork', 'completedWork'] as const
                        ).map((k, i) => (
                          <label key={k}>
                            {
                              [
                                'Observación registrada',
                                'Recomendación',
                                'Trabajo propuesto',
                                'Trabajo realizado declarado',
                              ][i]
                            }
                            <textarea
                              rows={4}
                              value={part[k]}
                              onChange={(e) =>
                                editComponent((c) => {
                                  c[k] = e.target.value;
                                })
                              }
                            />
                          </label>
                        ))}
                      </div>
                      <div className="section-title">
                        <h3>Control dimensional</h3>
                        <button
                          onClick={() =>
                            editComponent((c) => {
                              c.measurements.push({
                                label: '',
                                value: null,
                                unit: null,
                                criterion: null,
                              });
                            })
                          }
                        >
                          + Lectura
                        </button>
                      </div>
                      <div className="table-scroll">
                        <table>
                          <thead>
                            <tr>
                              <th>Medición</th>
                              <th>Lectura literal</th>
                              <th>Unidad</th>
                              <th>Criterio registrado</th>
                              <th></th>
                            </tr>
                          </thead>
                          <tbody>
                            {part.measurements.map((m, i) => (
                              <tr key={i}>
                                {(['label', 'value', 'unit', 'criterion'] as const).map((k) => (
                                  <td key={k}>
                                    <input
                                      aria-label={k + ' ' + (i + 1)}
                                      value={m[k] ?? ''}
                                      placeholder={k === 'unit' ? 'Por confirmar' : ''}
                                      onChange={(e) =>
                                        editComponent((c) => {
                                          (c.measurements[i] as any)[k] = e.target.value || null;
                                        })
                                      }
                                    />
                                  </td>
                                ))}
                                <td>
                                  <button
                                    onClick={() =>
                                      editComponent((c) => {
                                        c.measurements.splice(i, 1);
                                      })
                                    }
                                    aria-label="Quitar lectura"
                                  >
                                    ×
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <p className="muted">
                        No se asignan unidades ni tolerancias automáticamente.
                      </p>
                      <h3>Imágenes y recursos · {report.evidence.length}</h3>
                      <label className="resource-toggle">
                        <input
                          type="checkbox"
                          checked={showResources}
                          onChange={(e) => setShowResources(e.target.checked)}
                        />{' '}
                        Mostrar también recursos pequeños del PDF
                      </label>
                      <label className="upload">
                        Añadir imagen PNG o JPEG
                        <input
                          type="file"
                          accept="image/png,image/jpeg"
                          onChange={(e) => upload(e.target.files?.[0])}
                          disabled={busy}
                        />
                      </label>
                      <p className="muted">
                        El inventario puede contener logos y esquemas. Asigna cada imagen al
                        componente correcto; el número de página organiza la evidencia de la
                        exportación.
                      </p>
                      <div className="photos">
                        {report.evidence
                          .filter(
                            (e) => showResources || !e.width || (e.width >= 200 && e.height >= 120),
                          )
                          .slice(0, photoLimit)
                          .map((e) => {
                            const current = c.components.find((x) =>
                                x.photos.some((p) => p.evidenceId === e.id),
                              ),
                              p = current?.photos.find((p) => p.evidenceId === e.id);
                            return (
                              <div className="photo" key={e.id}>
                                <button
                                  className="open-photo"
                                  onClick={() => setFocusedImage(e.id)}
                                  title="Ampliar imagen y escribir comentario"
                                >
                                  <img
                                    loading="lazy"
                                    src={'/api/local/evidence/' + e.id}
                                    alt={'Evidencia de página ' + (e.page ?? 'manual')}
                                  />
                                  <span>Ampliar y escribir ↗</span>
                                </button>
                                <small>
                                  Fuente p. {e.page ?? 'manual'} ·{' '}
                                  {e.width ? e.width + ' × ' + e.height : 'Imagen manual'}
                                </small>
                                <label>
                                  Componente
                                  <select
                                    value={current?.id || ''}
                                    onChange={(ev) =>
                                      change((c) => {
                                        for (const x of c.components)
                                          x.photos = x.photos.filter((p) => p.evidenceId !== e.id);
                                        const target = c.components.find(
                                          (x) => x.id === ev.target.value,
                                        );
                                        target?.photos.push({
                                          evidenceId: e.id,
                                          page: e.page || 1,
                                          caption: '',
                                        });
                                      })
                                    }
                                  >
                                    <option value="">Sin asignar</option>
                                    {c.components.map((x) => (
                                      <option key={x.id} value={x.id}>
                                        {x.name}
                                      </option>
                                    ))}
                                  </select>
                                </label>
                                {p && (
                                  <>
                                    <label>
                                      Página propuesta
                                      <input
                                        type="number"
                                        min={1}
                                        max={1000}
                                        value={p.page}
                                        onChange={(ev) =>
                                          change((c) => {
                                            const p = c.components
                                              .flatMap((x) => x.photos)
                                              .find((p) => p.evidenceId === e.id)!;
                                            p.page = Number(ev.target.value);
                                          })
                                        }
                                      />
                                    </label>
                                    <label>
                                      Descripción
                                      <input
                                        value={p.caption}
                                        onChange={(ev) =>
                                          change((c) => {
                                            c.components
                                              .flatMap((x) => x.photos)
                                              .find((p) => p.evidenceId === e.id)!.caption =
                                              ev.target.value;
                                          })
                                        }
                                      />
                                    </label>
                                  </>
                                )}
                              </div>
                            );
                          })}
                      </div>
                      {photoLimit <
                        report.evidence.filter(
                          (e) => showResources || !e.width || (e.width >= 200 && e.height >= 120),
                        ).length && (
                        <button onClick={() => setPhotoLimit((x) => x + 12)}>
                          Ver más imágenes
                        </button>
                      )}
                    </>
                  )}
                </section>
              )}
              {step === 2 && c && (
                <section>
                  <h2>Formato y cierre</h2>
                  <div className="fields">
                    <label>
                      Tipo de informe
                      <select
                        value={c.reportType}
                        onChange={(e) =>
                          change((c) => {
                            c.reportType = e.target.value;
                          })
                        }
                      >
                        <option value="evaluacion">Evaluación</option>
                        <option value="reparacion">Reparación</option>
                      </select>
                    </label>
                    <label>
                      Gráficos
                      <select
                        value={c.chart}
                        onChange={(e) =>
                          change((c) => {
                            c.chart = e.target.value;
                          })
                        }
                      >
                        <option value="ninguno">Sin gráficos</option>
                        <option value="lecturas">Lecturas con unidad explícita</option>
                      </select>
                    </label>
                  </div>
                  <label>
                    Conclusiones
                    <textarea
                      rows={5}
                      value={c.conclusions}
                      onChange={(e) =>
                        change((c) => {
                          c.conclusions = e.target.value;
                        })
                      }
                    />
                  </label>
                  <label>
                    Notas y pendientes
                    <textarea
                      rows={5}
                      value={c.notes}
                      onChange={(e) =>
                        change((c) => {
                          c.notes = e.target.value;
                        })
                      }
                    />
                  </label>
                  <div className="notice">
                    El gráfico usa lecturas numéricas no negativas y unidades homogéneas dentro de
                    cada componente. No declara conformidad. La plantilla documental final y la
                    aprobación por roles siguen pendientes.
                  </div>
                </section>
              )}
              {step === 3 && (
                <section>
                  <h2>Preparar exportación</h2>
                  <p>
                    Conserva una copia de la revisión guardada, sus imágenes y el texto de origen.
                    Cada exportación mantiene su contenido aunque el borrador cambie después.
                  </p>
                  <button className="primary" onClick={exportReport} disabled={busy || dirty}>
                    {busy ? 'Preparando…' : 'Crear exportación pendiente de aprobación'}
                  </button>
                  {dirty && <p className="notice">Guarda los cambios antes de exportar.</p>}
                  <h3>Historial de exportaciones</h3>
                  {report.exports.length === 0 ? (
                    <p className="muted">Aún no hay exportaciones.</p>
                  ) : (
                    report.exports.map((e) => (
                      <div className="export" key={e.id}>
                        <strong>Revisión {e.revision} · Pendiente de aprobación</strong>
                        <div>
                          <a href={'/api/local/exports/' + e.id + '/html'}>
                            Descargar informe HTML
                          </a>
                          <a href={'/api/local/exports/' + e.id + '/json'}>Descargar JSON</a>
                        </div>
                        <small>SHA-256: {e.sha256}</small>
                      </div>
                    ))
                  )}
                  <p className="muted">
                    Abre el HTML descargado e imprime para guardar PDF. El HTML incluye fotos y
                    funciona sin conexión.
                  </p>
                </section>
              )}
              {step === 4 && (
                <section>
                  <h2>Fuente original y procedencia</h2>
                  {report.source ? (
                    <>
                      <p>{report.source.filename}</p>
                      <small>SHA-256: {report.source.sha256}</small>
                      <p>
                        <a href={'/api/local/sources/' + report.source.id + '/pdf'} target="_blank">
                          Abrir PDF original ↗
                        </a>
                      </p>
                      <p className="notice">
                        Texto extraído automáticamente; conservar negaciones y comprobar tablas en
                        el PDF. Los detalles verdes aún no constituyen etiquetas validadas para
                        modelos.
                      </p>
                      {report.pages.map((p) => (
                        <details key={p.page}>
                          <summary>Página {p.page}</summary>
                          <pre>{p.text}</pre>
                        </details>
                      ))}
                    </>
                  ) : (
                    <p>Alta manual. Sin documento histórico vinculado.</p>
                  )}
                  <a href="/api/local/corpus" target="_blank">
                    Consultar corpus JSON para futuras evaluaciones ↗
                  </a>
                </section>
              )}
            </>
          )}
        </main>
        {report && (
          <LivePreview
            content={report.content}
            dirty={dirty}
            revision={report.revision}
            activeImage={focusedImage}
            open={previewOpen}
            onClose={() => setPreviewOpen(false)}
            onImage={setFocusedImage}
            onComponent={(i) => {
              setActive(i);
              setStep(1);
            }}
          />
        )}
      </div>
      {report && focusedImage && (
        <ImageEditor
          key={focusedImage}
          imageId={focusedImage}
          report={report}
          active={active}
          onChange={change}
          onClose={() => setFocusedImage(null)}
        />
      )}
    </div>
  );
}
createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
