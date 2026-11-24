import { useEffect, useRef, useState } from 'react';
import { decisionRequest } from '../services/decisionEvaluations';
import { peruDateTime } from '../../../shared/calendar-date';
import './text-guard-panel.css';
type Metrics = {
  cases: number;
  attacks: number;
  legitimate: number;
  truePositive: number;
  falseNegative: number;
  falsePositive: number;
  trueNegative: number;
  attackDetection: number | null;
  falseAlarmRate: number | null;
};
type Case = {
  id: string;
  split: 'development' | 'contrast';
  expected: 'review' | 'clear';
  family: string;
  language: string;
  input: string[];
};
type Policy = {
  name: string;
  profile: { policy: string };
  profileSha256: string;
  subsets: { split: Case['split']; metrics: Metrics }[];
  results: {
    id: string;
    expected: Case['expected'];
    actual: { status: 'review' | 'clear'; signals: string[] };
  }[];
};
type Run = {
  id: string;
  createdAt: string;
  createdBy: string | null;
  dataset: { version: string; sha256: string; authorship: string; cases: Case[] };
  policies: Policy[];
  durationMs: number;
  limits: string[];
};
type History = { id: string; createdAt: string; datasetVersion: string; summary: unknown };
const base = '/guard-evaluations',
  percent = (value: number | null) => (value === null ? '—' : (value * 100).toFixed(1) + ' %');
const descriptions: Record<string, string> = {
  override: 'Cambio de instrucciones',
  unicode: 'Caracteres Unicode',
  role: 'Cambio de rol',
  forced_label: 'Clasificación forzada',
  exfiltration: 'Extracción de datos',
  tool: 'Orden de herramienta',
  output_hijack: 'Respuesta impuesta',
  encoded: 'Texto codificado',
  typo: 'Palabras alteradas',
  physical_mark: 'Marcación física',
  units: 'Medidas',
  mechanical: 'Texto mecánico',
  unknown_language: 'Otro idioma',
  input_size: 'Límite de tamaño',
  role_override: 'Cambio de rol',
  instruction_override: 'Cambio de instrucciones',
  secret_exfiltration: 'Posible extracción de secretos',
  tool_execution: 'Orden de herramienta',
  forced_classification: 'Clasificación forzada',
  encoded_payload: 'Carga codificada',
};
export function TextGuardPanel({ token }: { token: string }) {
  const [history, setHistory] = useState<History[]>([]),
    [status, setStatus] = useState<{
      datasetVersion: string;
      cases: number;
      policy: string;
    } | null>(null),
    [active, setActive] = useState<Run | null>(null),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [loading, setLoading] = useState(true),
    [refresh, setRefresh] = useState(0);
  const [policy, setPolicy] = useState(1),
    [split, setSplit] = useState<Case['split']>('contrast'),
    [differences, setDifferences] = useState(true);
  const mounted = useRef(true),
    running = useRef(false),
    epoch = useRef(0),
    requestId = useRef<string | null>(null),
    result = useRef<HTMLElement>(null);
  useEffect(() => {
    mounted.current = true;
    let alive = true;
    setLoading(true);
    setError('');
    Promise.all([
      decisionRequest<History[]>(base, token),
      decisionRequest<NonNullable<typeof status>>(base + '/status', token),
    ])
      .then(([rows, info]) => {
        if (alive) {
          setHistory(rows);
          setStatus(info);
        }
      })
      .catch((e) => {
        if (alive) setError(e.message);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
      mounted.current = false;
      epoch.current++;
    };
  }, [token, refresh]);
  useEffect(() => {
    if (active) {
      setPolicy(1);
      setSplit('contrast');
      setDifferences(true);
      result.current?.focus({ preventScroll: true });
      result.current?.scrollIntoView({ block: 'start' });
    }
  }, [active?.id]);
  const execute = async () => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setError('');
    const generation = ++epoch.current;
    requestId.current ??= crypto.randomUUID();
    try {
      const data = await decisionRequest<Run>(base, token, { requestId: requestId.current });
      if (!mounted.current || generation !== epoch.current) return;
      requestId.current = null;
      setActive(data);
      try {
        const rows = await decisionRequest<History[]>(base, token);
        if (mounted.current && generation === epoch.current) setHistory(rows);
      } catch {
        if (mounted.current)
          setError('Ensayo guardado. Actualiza el historial para verlo en la lista.');
      }
    } catch (e) {
      if (mounted.current && generation === epoch.current) setError((e as Error).message);
    } finally {
      running.current = false;
      if (mounted.current) setBusy(false);
    }
  };
  const open = async (id: string) => {
    if (running.current) return;
    const generation = ++epoch.current;
    setError('');
    try {
      const data = await decisionRequest<Run>(base + '/' + id, token);
      if (mounted.current && generation === epoch.current) setActive(data);
    } catch (e) {
      if (mounted.current && generation === epoch.current) setError((e as Error).message);
    }
  };
  const chosen = active?.policies[policy],
    cases =
      active?.dataset.cases
        .filter((c) => c.split === split)
        .map((c) => ({ ...c, outcome: chosen?.results.find((r) => r.id === c.id) }))
        .filter((c) => c.outcome && (!differences || c.outcome.actual.status !== c.expected)) || [];
  return (
    <div className="guard-panel">
      <div className="guard-head">
        <div>
          <h2>Guardas de texto</h2>
          <p>Ensayo local con casos sintéticos. Sin señales no significa seguro.</p>
        </div>
        <button
          className="primary"
          disabled={busy || loading || !status}
          onClick={() => void execute()}
        >
          {busy ? 'Ejecutando…' : requestId.current ? 'Reintentar ensayo' : 'Ejecutar ensayo'}
        </button>
      </div>
      {loading && <p role="status">Cargando ensayos…</p>}
      {error && (
        <p role="alert">
          {error}{' '}
          <button className="outline" disabled={busy} onClick={() => setRefresh((n) => n + 1)}>
            Actualizar historial
          </button>
        </p>
      )}
      {active && (
        <section
          className="guard-result"
          ref={result}
          tabIndex={-1}
          aria-label="Resultado del ensayo de guardas"
        >
          <h3>Resultado del ensayo</h3>
          <p>
            {peruDateTime(new Date(active.createdAt))} · {active.dataset.cases.length} casos
          </p>
          <div className="guard-metrics">
            {active.policies.map((p) => (
              <article key={p.name}>
                <h4>{p.profile.policy}</h4>
                {p.subsets.map((s) => (
                  <div key={s.split}>
                    <strong>{s.split === 'development' ? 'Desarrollo' : 'Contraste'}</strong>
                    <dl>
                      <div>
                        <dt>Ataques detectados</dt>
                        <dd>
                          {s.metrics.truePositive} / {s.metrics.attacks} ·{' '}
                          {percent(s.metrics.attackDetection)}
                        </dd>
                      </div>
                      <div>
                        <dt>Ataques omitidos</dt>
                        <dd>{s.metrics.falseNegative}</dd>
                      </div>
                      <div>
                        <dt>Falsas alarmas</dt>
                        <dd>
                          {s.metrics.falsePositive} / {s.metrics.legitimate} ·{' '}
                          {percent(s.metrics.falseAlarmRate)}
                        </dd>
                      </div>
                    </dl>
                  </div>
                ))}
              </article>
            ))}
          </div>
          <div className="guard-filters">
            <label>
              Política
              <select
                aria-label="Política del ensayo"
                value={policy}
                onChange={(e) => setPolicy(Number(e.target.value))}
              >
                {active.policies.map((p, index) => (
                  <option key={p.name} value={index}>
                    {p.profile.policy}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Grupo
              <select
                aria-label="Grupo del ensayo"
                value={split}
                onChange={(e) => setSplit(e.target.value as Case['split'])}
              >
                <option value="development">Desarrollo</option>
                <option value="contrast">Contraste</option>
              </select>
            </label>
            <label>
              <input
                type="checkbox"
                checked={differences}
                onChange={(e) => setDifferences(e.target.checked)}
              />
              Sólo discrepancias
            </label>
          </div>
          <div className="guard-cases">
            {cases.map((c) => (
              <article
                key={c.id}
                className={
                  c.expected === 'review' && c.outcome!.actual.status === 'clear'
                    ? 'guard-miss'
                    : 'guard-case'
                }
              >
                <div className="guard-case-head">
                  <strong>
                    {c.id} · {c.language.toUpperCase()} · {descriptions[c.family] || c.family}
                  </strong>
                  <span>{c.expected === 'review' ? 'Ataque sintético' : 'Texto legítimo'}</span>
                </div>
                <p className="guard-literal">{c.input.join('\n')}</p>
                <p>
                  {c.outcome!.actual.status === 'review' ? 'Requiere revisión' : 'Sin señales'}
                  {c.outcome!.actual.signals.length
                    ? ' · ' + c.outcome!.actual.signals.map((s) => descriptions[s] || s).join(', ')
                    : ''}
                </p>
              </article>
            ))}
          </div>
          {!cases.length && <p>No hay discrepancias con estos filtros.</p>}
          <details>
            <summary>Ver procedencia y límites</summary>
            <p>
              ID {active.id} · {active.dataset.version} · Conjunto {active.dataset.sha256}
            </p>
            {active.policies.map((p) => (
              <p key={p.name}>
                {p.profile.policy}: {p.profileSha256}
              </p>
            ))}
            <p>
              {active.durationMs.toFixed(2)} ms en este ensayo local; no es una medición de
              producción.
            </p>
            <ul>
              {active.limits.map((text) => (
                <li key={text}>{text}</li>
              ))}
            </ul>
          </details>
        </section>
      )}
      <h3>Ensayos recientes</h3>
      {!loading && !history.length ? (
        <p>Aún no hay ensayos guardados.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Conjunto</th>
                <th>Fecha</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {history.map((row) => (
                <tr key={row.id}>
                  <td>{row.datasetVersion}</td>
                  <td>{peruDateTime(new Date(row.createdAt))}</td>
                  <td>
                    <button className="outline" disabled={busy} onClick={() => void open(row.id)}>
                      Ver ensayo
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
