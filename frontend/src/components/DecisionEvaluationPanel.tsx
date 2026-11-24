import { useEffect, useRef, useState } from 'react';
import { listSavedReports, type SavedReportRow } from '../services/savedReports';
import {
  decisionRequest,
  type DecisionEvaluation,
  type DecisionProvider,
} from '../services/decisionEvaluations';
import { peruDateTime } from '../../../shared/calendar-date';
import './decision-evaluations.css';
import { DecisionDatasetPanel } from './DecisionDatasetPanel';
import { TextGuardPanel } from './TextGuardPanel';
const names: Record<string, string> = { local: 'Local', typesafe: 'Jev', openai: 'OpenAI' },
  levels: Record<string, string> = {
    good: 'Buen estado',
    minor: 'Trabajo menor',
    work: 'Requiere trabajo',
  };
const messages: Record<string, string> = {
  unsafe_text: 'Revisión de instrucciones en el texto',
  empty: 'Sin texto para evaluar',
  input_limit: 'Texto fuera del límite de evaluación',
  external_disabled: 'Transferencia externa deshabilitada',
  not_configured: 'Sin configurar',
  pinned_model_required: 'Falta fijar la versión del modelo',
  invalid_configuration: 'Revisar configuración',
  provider_refusal: 'El modelo no respondió',
  model_changed: 'Cambió el modelo solicitado',
  local_unavailable: 'Modelo local no disponible',
  uncertain_probabilities: 'Probabilidades no concluyentes',
  inconsistent_levels: 'Niveles contradictorios',
  accepted: 'Propuesta',
  low_score: 'Similitud insuficiente',
  low_margin: 'Margen insuficiente',
  timeout: 'El proveedor tardó demasiado',
  http_401: 'Revisar la clave del proveedor',
  http_403: 'Acceso al proveedor no permitido',
  http_404: 'Modelo o servicio no disponible',
  http_429: 'Límite del proveedor',
  response_limit: 'Respuesta fuera del límite',
  invalid_response: 'Respuesta del proveedor no válida',
  invalid_answers: 'Respuesta del proveedor incompleta',
  invalid_probability: 'Probabilidades no válidas',
  invalid_usage: 'Uso reportado no válido',
  transport_error: 'Proveedor no disponible',
};
type Provider = {
  id: DecisionProvider;
  enabled: boolean;
  model: string | null;
  reason: string | null;
};
type Targets = {
  id: string;
  documentCode: string;
  revision: number;
  components: { id: string; name: string }[];
};
export function DecisionEvaluationPanel({ token }: { token: string }) {
  const [reports, setReports] = useState<SavedReportRow[]>([]),
    [providers, setProviders] = useState<Provider[]>([]),
    [selected, setSelected] = useState(''),
    [targets, setTargets] = useState<Targets | null>(null),
    [piece, setPiece] = useState(''),
    [chosen, setChosen] = useState<DecisionProvider[]>(['local']),
    [history, setHistory] = useState<DecisionEvaluation[]>([]),
    [evaluation, setEvaluation] = useState<DecisionEvaluation | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const mounted = useRef(true),
    generation = useRef(0),
    running = useRef(false),
    resultRef = useRef<HTMLElement>(null),
    [reload, setReload] = useState(0);
  const [mode, setMode] = useState<'compare' | 'dataset' | 'guard'>('compare');
  useEffect(() => {
    if (evaluation) {
      resultRef.current?.scrollIntoView({ block: 'start' });
      resultRef.current?.focus({ preventScroll: true });
    }
  }, [evaluation]);
  useEffect(() => {
    mounted.current = true;
    let active = true;
    setError('');
    Promise.all([
      listSavedReports(),
      decisionRequest<{ providers: Provider[] }>('/providers', token),
      decisionRequest<DecisionEvaluation[]>('', token),
    ])
      .then(([rows, status, entries]) => {
        if (active) {
          setReports(rows);
          setProviders(status.providers);
          setHistory(entries);
        }
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
      mounted.current = false;
      generation.current++;
    };
  }, [token, reload]);
  useEffect(() => {
    let active = true;
    setTargets(null);
    setPiece('');
    if (selected)
      decisionRequest<Targets>('/reports/' + encodeURIComponent(selected) + '/targets', token)
        .then((data) => {
          if (active) {
            setTargets(data);
            setPiece(data.components[0]?.id || '');
          }
        })
        .catch((e) => {
          if (active) setError(e.message);
        });
    return () => {
      active = false;
    };
  }, [selected, token, reload]);
  const execute = async () => {
    if (running.current || !targets || !piece || !chosen.length) return;
    running.current = true;
    setBusy(true);
    setError('');
    const epoch = ++generation.current;
    try {
      const result = await decisionRequest<DecisionEvaluation>('', token, {
        reportId: targets.id,
        revision: targets.revision,
        componentId: piece,
        providers: chosen,
      });
      if (!mounted.current || epoch !== generation.current) return;
      setEvaluation(result);
      const entries = await decisionRequest<DecisionEvaluation[]>('', token);
      if (mounted.current && epoch === generation.current) setHistory(entries);
    } catch (e) {
      if (mounted.current && epoch === generation.current) setError((e as Error).message);
    } finally {
      running.current = false;
      if (mounted.current) setBusy(false);
    }
  };
  const open = async (id: string) => {
    const epoch = ++generation.current;
    setError('');
    try {
      const result = await decisionRequest<DecisionEvaluation>('/' + id, token);
      if (mounted.current && epoch === generation.current) setEvaluation(result);
    } catch (e) {
      if (mounted.current && epoch === generation.current) setError((e as Error).message);
    }
  };
  return (
    <div className="decision-panel">
      <div className="decision-providers">
        <button
          className={mode === 'compare' ? 'primary' : 'outline'}
          aria-pressed={mode === 'compare'}
          onClick={() => setMode('compare')}
        >
          Comparar
        </button>
        <button
          className={mode === 'dataset' ? 'primary' : 'outline'}
          aria-pressed={mode === 'dataset'}
          onClick={() => setMode('dataset')}
        >
          Revisar casos
        </button>
        <button
          className={mode === 'guard' ? 'primary' : 'outline'}
          aria-pressed={mode === 'guard'}
          onClick={() => setMode('guard')}
        >
          Guardas
        </button>
      </div>
      {mode === 'guard' ? (
        <TextGuardPanel token={token} />
      ) : mode === 'dataset' ? (
        <DecisionDatasetPanel token={token} />
      ) : (
        <>
          <h2>Evaluar clasificadores</h2>
          <p>Compara propuestas sobre una versión guardada, sin cambiar el informe.</p>
          {error && (
            <p role="alert" className="saved-report-error">
              {error}{' '}
              <button
                className="outline"
                disabled={busy}
                onClick={() => setReload((value) => value + 1)}
              >
                Actualizar
              </button>
            </p>
          )}
          <div className="decision-fields">
            <label>
              Informe
              <select
                aria-label="Informe para evaluar"
                value={selected}
                disabled={busy}
                onChange={(e) => {
                  generation.current++;
                  setSelected(e.target.value);
                  setEvaluation(null);
                  setError('');
                }}
              >
                <option value="">Seleccionar informe</option>
                {reports.map((row) => (
                  <option key={row.id} value={row.id}>
                    {row.documentCode} · V{row.revision} · OT {row.ot} · {row.cliente}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Pieza
              <select
                aria-label="Pieza para evaluar"
                value={piece}
                disabled={busy || !targets}
                onChange={(e) => {
                  generation.current++;
                  setPiece(e.target.value);
                  setEvaluation(null);
                }}
              >
                <option value="">Seleccionar pieza</option>
                {targets?.components.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="decision-providers">
            {providers.map((provider) => (
              <label key={provider.id}>
                <input
                  type="checkbox"
                  checked={chosen.includes(provider.id)}
                  disabled={busy || !provider.enabled}
                  onChange={(e) =>
                    setChosen((previous) =>
                      e.target.checked
                        ? [...previous, provider.id]
                        : previous.filter((id) => id !== provider.id),
                    )
                  }
                />
                {names[provider.id]}
                {!provider.enabled && (
                  <span>{messages[provider.reason || ''] || 'No disponible'}</span>
                )}
              </label>
            ))}
            <button
              className="primary"
              disabled={busy || !targets || !piece || !chosen.length}
              onClick={() => void execute()}
            >
              {busy ? 'Evaluando…' : 'Evaluar'}
            </button>
          </div>
          {evaluation && (
            <section
              ref={resultRef}
              className="decision-result"
              role="region"
              aria-label="Resultado de la evaluación"
              tabIndex={-1}
            >
              <h3>
                {evaluation.documentCode} · V{evaluation.revision} · {evaluation.component}
              </h3>
              <div className="decision-result-grid">
                {evaluation.runs.map((run) => (
                  <article key={run.provider}>
                    <h4>{names[run.provider]}</h4>
                    <strong>
                      {run.status === 'classified'
                        ? run.levels.map((level) => levels[level]).join(' + ')
                        : messages[run.error || ''] ||
                          (run.status === 'unavailable' ? 'No disponible' : 'Requiere revisión')}
                    </strong>
                    <p>
                      {run.metric === 'cosine_similarity'
                        ? 'Similitud coseno'
                        : run.metric === 'provider_probability'
                          ? 'Probabilidad del proveedor'
                          : 'Sin resultado válido'}
                    </p>
                    <dl>
                      <div>
                        <dt>Modelo</dt>
                        <dd>{run.modelResolved || run.modelRequested || '—'}</dd>
                      </div>
                      <div>
                        <dt>Entrada / salida</dt>
                        <dd>
                          {run.usage.inputTokens ?? '—'} / {run.usage.outputTokens ?? '—'} tokens
                        </dd>
                      </div>
                      <div>
                        <dt>Caché</dt>
                        <dd>{run.usage.cachedInputTokens ?? '—'} tokens</dd>
                      </div>
                      <div>
                        <dt>Duración</dt>
                        <dd>{(run.usage.latencyMs / 1000).toFixed(2)} s</dd>
                      </div>
                    </dl>
                    {run.guard.remoteProbability !== null && (
                      <p>
                        Señal de instrucciones: {(run.guard.remoteProbability * 100).toFixed(1)} %
                      </p>
                    )}
                    <details>
                      <summary>Ver cláusulas</summary>
                      {run.clauses.map((clause, i) => (
                        <div className="decision-clause" key={i}>
                          <p>{clause.text}</p>
                          <span>{messages[clause.reason] || 'Requiere revisión'}</span>
                          <ul>
                            {clause.scores.map((score) => (
                              <li key={score.level}>
                                {levels[score.level]}:{' '}
                                {run.metric === 'provider_probability'
                                  ? (score.value * 100).toFixed(1) + ' %'
                                  : score.value.toFixed(3)}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </details>
                  </article>
                ))}
              </div>
              <small>
                Propuesta pendiente de revisión técnica.
                {evaluation.runs.some((run) => run.metric === 'provider_probability') &&
                  ' Los porcentajes del proveedor aún no están calibrados con estos informes.'}
              </small>
            </section>
          )}
          <h3>Evaluaciones recientes</h3>
          {!history.length ? (
            <p>Aún no hay evaluaciones.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Informe</th>
                    <th>Pieza</th>
                    <th>Fecha</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((row) => (
                    <tr key={row.id}>
                      <td>
                        {row.documentCode} · V{row.revision}
                      </td>
                      <td>{row.component}</td>
                      <td>{peruDateTime(new Date(row.createdAt))}</td>
                      <td>
                        <button
                          className="outline"
                          disabled={busy}
                          onClick={() => void open(row.id)}
                        >
                          Ver
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
