import { useEffect, useRef, useState } from 'react';
import { decisionRequest } from '../services/decisionEvaluations';
import { peruDateTime } from '../../../shared/calendar-date';
type Level = 'good' | 'minor' | 'work';
type Review = {
  revision: number;
  status: 'pending' | 'reviewed';
  levels: Level[];
  reviewer?: string;
  note?: string;
};
type Case = {
  id: string;
  reportId: string;
  documentCode: string;
  revision: number;
  ot: string;
  component: string;
  componentId: string;
  reasons: string[];
  input: { components: { observation: string; recommendation: string }[] };
  review: Review;
};
type Dataset = { id: string; createdAt: string; configVersion: string; cases: Case[] };
type Summary = { id: string; createdAt: string; configVersion: string; total: number };
type Metrics = {
  eligible: number;
  excluded: number;
  reviewed: number;
  groups: {
    provider: string;
    modelResolved: string | null;
    policyVersion: string;
    evaluated: number;
    classified: number;
    abstained: number;
    unavailable: number;
    coverage: number | null;
    reviewedClassified: number;
    reviewedAbstained: number;
    selectiveAccuracy: number | null;
    perLevel: {
      level: Level;
      tp: number;
      fp: number;
      fn: number;
      precision: number | null;
      recall: number | null;
    }[];
  }[];
};
const names: Record<Level, string> = {
  good: 'Buen estado',
  minor: 'Trabajo menor',
  work: 'Requiere trabajo',
};
const reasons: Record<string, string> = {
  unknown_source: 'Sin fuente verificable',
  unknown_example_source: 'Procedencia de ejemplos incompleta',
  source_ot_mismatch: 'OT distinta de la fuente',
  example_document: 'Documento usado en ejemplos',
  example_ot: 'OT usada en ejemplos',
  example_text: 'Texto repetido en ejemplos',
  duplicate: 'Documento y texto duplicados',
  unsafe_text: 'Texto que requiere revisión de instrucciones',
  input_limit: 'Texto fuera de límite',
  empty: 'Sin texto',
};
const percent = (value: number | null) => (value === null ? '—' : (value * 100).toFixed(1) + ' %');
export function DecisionDatasetPanel({ token }: { token: string }) {
  const [list, setList] = useState<Summary[]>([]),
    [dataset, setDataset] = useState<Dataset | null>(null),
    [metrics, setMetrics] = useState<Metrics | null>(null),
    [selected, setSelected] = useState(''),
    [levels, setLevels] = useState<Level[]>([]),
    [reviewer, setReviewer] = useState(''),
    [note, setNote] = useState(''),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const mounted = useRef(true),
    running = useRef(false),
    epoch = useRef(0);
  useEffect(() => {
    mounted.current = true;
    decisionRequest<Summary[]>('/datasets', token)
      .then((rows) => {
        if (mounted.current) setList(rows);
      })
      .catch((e) => {
        if (mounted.current) setError(e.message);
      });
    return () => {
      mounted.current = false;
      epoch.current++;
    };
  }, [token]);
  const entry = dataset?.cases.find((c) => c.id === selected),
    eligible = dataset?.cases.filter((c) => !c.reasons.length) || [];
  useEffect(() => {
    setLevels(entry?.review.levels || []);
    setReviewer(entry?.review.reviewer || '');
    setNote(entry?.review.note || '');
  }, [entry]);
  const task = async (action: () => Promise<void>) => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (e) {
      if (mounted.current) setError((e as Error).message);
    } finally {
      running.current = false;
      if (mounted.current) setBusy(false);
    }
  };
  const load = async (id: string, keepCase?: string) => {
    const ticket = ++epoch.current,
      [row, result] = await Promise.all([
        decisionRequest<Dataset>('/datasets/' + id, token),
        decisionRequest<Metrics>('/datasets/' + id + '/metrics', token),
      ]);
    if (!mounted.current || ticket !== epoch.current) return;
    setDataset(row);
    setMetrics(result);
    setSelected(
      keepCase ||
        row.cases.find((c) => !c.reasons.length && c.review.status === 'pending')?.id ||
        row.cases.find((c) => !c.reasons.length)?.id ||
        '',
    );
  };
  const prepare = () =>
    task(async () => {
      const row = await decisionRequest<Dataset>('/datasets', token, {});
      if (!mounted.current) return;
      const rows = await decisionRequest<Summary[]>('/datasets', token);
      if (!mounted.current) return;
      setList(rows);
      await load(row.id);
    });
  const save = (status: 'pending' | 'reviewed') =>
    task(async () => {
      if (!dataset || !entry) return;
      await decisionRequest('/datasets/' + dataset.id + '/cases/' + entry.id + '/reviews', token, {
        expectedRevision: entry.review.revision,
        status,
        levels: status === 'reviewed' ? levels : [],
        reviewer,
        note,
      });
      await load(dataset.id, entry.id);
    });
  const evaluate = () =>
    task(async () => {
      if (!dataset || !entry) return;
      await decisionRequest(
        '/datasets/' + dataset.id + '/cases/' + entry.id + '/evaluate',
        token,
        {},
      );
      await load(dataset.id, entry.id);
    });
  const valid = reviewer.trim().length >= 2 && note.trim().length >= 3;
  return (
    <section className="decision-dataset">
      <h3>Conjunto de evaluación</h3>
      {error && (
        <p role="alert" className="saved-report-error">
          {error}{' '}
          <button
            className="outline"
            disabled={busy}
            onClick={() =>
              void task(async () => {
                const rows = await decisionRequest<Summary[]>('/datasets', token);
                if (mounted.current) setList(rows);
                if (dataset) await load(dataset.id, entry?.id);
              })
            }
          >
            Actualizar
          </button>
        </p>
      )}
      <div className="decision-fields">
        <label>
          Conjunto
          <select
            aria-label="Conjunto de evaluación"
            disabled={busy}
            value={dataset?.id || ''}
            onChange={(e) => {
              const id = e.target.value;
              if (id) void task(() => load(id));
            }}
          >
            <option value="">Seleccionar conjunto</option>
            {list.map((row) => (
              <option key={row.id} value={row.id}>
                {peruDateTime(new Date(row.createdAt))} · {row.total} piezas · configuración{' '}
                {row.configVersion}
              </option>
            ))}
          </select>
        </label>
        <div className="dataset-prepare">
          <button className="outline" disabled={busy} onClick={() => void prepare()}>
            {busy ? 'Procesando…' : 'Preparar conjunto'}
          </button>
        </div>
      </div>
      {dataset && metrics && (
        <>
          <p>
            {metrics.eligible} disponibles · {metrics.excluded} excluidas · {metrics.reviewed}{' '}
            revisadas
          </p>
          <details>
            <summary>Ver exclusiones</summary>
            <ul>
              {Object.entries(reasons).map(([key, label]) => {
                const count = dataset.cases.filter((c) => c.reasons.includes(key)).length;
                return count ? (
                  <li key={key}>
                    {label}: {count}
                  </li>
                ) : null;
              })}
            </ul>
            <small>Un caso puede tener varios motivos. No se detectan todas las paráfrasis.</small>
          </details>
          {eligible.length > 0 && (
            <label className="dataset-case-select">
              Pieza
              <select
                aria-label="Caso para revisar"
                value={selected}
                disabled={busy}
                onChange={(e) => setSelected(e.target.value)}
              >
                {eligible.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.documentCode} · V{c.revision} · OT {c.ot} · {c.component}
                    {c.review.status === 'reviewed' ? ' · Revisada' : ''}
                  </option>
                ))}
              </select>
            </label>
          )}
          {entry && (
            <div className="dataset-review">
              <h4>
                {entry.documentCode} · V{entry.revision} · {entry.component}
              </h4>
              <div className="dataset-source">
                <div>
                  <strong>Observación</strong>
                  <p>{entry.input.components[0].observation || 'Sin observación'}</p>
                </div>
                <div>
                  <strong>Recomendación</strong>
                  <p>{entry.input.components[0].recommendation || 'Sin recomendación'}</p>
                </div>
              </div>
              <div className="decision-providers">
                {(Object.keys(names) as Level[]).map((level) => (
                  <label key={level}>
                    <input
                      type="checkbox"
                      checked={levels.includes(level)}
                      disabled={busy}
                      onChange={(e) =>
                        setLevels((old) =>
                          e.target.checked
                            ? level === 'good'
                              ? ['good']
                              : [...old.filter((v) => v !== 'good'), level]
                            : old.filter((v) => v !== level),
                        )
                      }
                    />
                    {names[level]}
                  </label>
                ))}
              </div>
              <div className="decision-fields">
                <label>
                  Revisor
                  <input
                    aria-label="Revisor de etiquetas"
                    maxLength={80}
                    value={reviewer}
                    disabled={busy}
                    onChange={(e) => setReviewer(e.target.value)}
                  />
                </label>
                <label>
                  Motivo
                  <textarea
                    aria-label="Motivo de la revisión"
                    maxLength={1000}
                    value={note}
                    disabled={busy}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </label>
              </div>
              <div className="decision-providers">
                <button
                  className="primary"
                  disabled={busy || !valid || !levels.length}
                  onClick={() => void save('reviewed')}
                >
                  Registrar revisión
                </button>
                <button
                  className="outline"
                  disabled={
                    busy || !valid || !entry.review.revision || entry.review.status === 'pending'
                  }
                  onClick={() => void save('pending')}
                >
                  Dejar pendiente
                </button>
                <button
                  className="outline"
                  disabled={busy || entry.review.status !== 'reviewed'}
                  onClick={() => void evaluate()}
                >
                  Evaluar local
                </button>
              </div>
              <small>
                {entry.review.status === 'reviewed'
                  ? 'Revisión registrada · versión ' + entry.review.revision
                  : 'Pendiente de revisión técnica'}
                . La revisión no cambia el informe.
              </small>
            </div>
          )}
          <h4>Resultados del conjunto</h4>
          {!metrics.groups.length ? (
            <p>Sin evaluaciones compatibles. La exactitud requiere etiquetas revisadas.</p>
          ) : (
            metrics.groups.map((group, i) => (
              <article className="dataset-metrics" key={i}>
                <strong>
                  {group.provider === 'local' ? 'Local' : group.provider} ·{' '}
                  {group.modelResolved || 'Modelo no disponible'} · {group.policyVersion}
                </strong>
                <p>
                  {group.evaluated} / {metrics.eligible} evaluadas · {group.classified} clasificadas
                  · {group.abstained} pendientes · {group.unavailable} no disponibles
                </p>
                <p>
                  Cobertura: {percent(group.coverage)} · Exactitud en clasificadas revisadas:{' '}
                  {percent(group.selectiveAccuracy)} ({group.reviewedClassified} casos) ·{' '}
                  {group.reviewedAbstained} revisadas con abstención
                </p>
                <details>
                  <summary>Ver resultados por nivel</summary>
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Nivel</th>
                          <th>Precisión</th>
                          <th>Recobrado</th>
                          <th>TP / FP / FN</th>
                        </tr>
                      </thead>
                      <tbody>
                        {group.perLevel.map((row) => (
                          <tr key={row.level}>
                            <td>{names[row.level]}</td>
                            <td>{percent(row.precision)}</td>
                            <td>{percent(row.recall)}</td>
                            <td>
                              {row.tp} / {row.fp} / {row.fn}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <small>
                    Calculado sólo en las piezas revisadas y clasificadas; las abstenciones se
                    cuentan aparte. No mide calibración.
                  </small>
                </details>
              </article>
            ))
          )}
        </>
      )}
    </section>
  );
}
