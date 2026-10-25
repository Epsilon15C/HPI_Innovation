import React, { useEffect, useRef, useState } from "react";
import {
  Upload,
  FileText,
  ScanLine,
  Check,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  X,
  Search,
  History,
  AlertTriangle,
  Download,
  CheckCircle2,
} from "lucide-react";
import type { State } from "../shared/domain";
import { tableOriginLabel } from "../shared/presentation";
import {
  blockers,
  normalizeDecimal,
  type ReviewedFields,
} from "../shared/intake-contract";
type Api = (path: string, body?: unknown, method?: string) => Promise<any>;
type Context = {
  purpose: "auto" | "request" | "quote";
  otId: string | null;
  requestId: string | null;
  language: "auto" | "es" | "en" | "pt";
  originChannel?: "whatsapp" | "email" | "telefono" | "portal" | "manual";
};
type Source = {
  id: string;
  title: string;
  filename: string;
  mime: string;
  sha256: string;
  size: number;
  status: string;
  progress: number;
  stage: string;
  error: string | null;
  revision: number;
  current_run: string | null;
  context: Context;
  created_at: string;
  response_message_id?: string | null;
};
type Row = {
  id: string;
  run_id: string;
  ordinal: number;
  kind: string;
  status: string;
  revision: number;
  fields: ReviewedFields;
  flags: string[];
  raw: any;
  evidence: {
    segment: number;
    quote: string;
    page: number | null;
    startMs: number | null;
    endMs: number | null;
    method: string;
    sourceConfidence?: number | null;
  };
};
const labels: Record<string, string> = {
  queued: "En cola",
  running: "Procesando",
  succeeded: "Listo para revisar",
  failed: "Requiere atención",
  cancelled: "Cancelado",
  proposed: "Propuesta",
  applied: "Registrado en OT",
  rejected: "Descartado",
  request: "Requerimiento",
  quote: "Cotización",
  other: "Otro",
  text: "Texto",
  native: "Texto PDF",
  ocr: "Lectura de imagen",
  asr: "Transcripción",
  table: "Tabla estándar",
};
const date = (value: string) =>
  new Intl.DateTimeFormat("es-PE", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Lima",
  }).format(new Date(value));
const stamp = (ms: number | null) =>
  ms === null
    ? ""
    : `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`;
const tone = (value: string) =>
  ["succeeded", "applied"].includes(value)
    ? "info"
    : value === "failed"
      ? "red"
      : ["cancelled", "rejected"].includes(value)
        ? "gray"
        : "amber";
const emptyContext: Context = {
  purpose: "auto",
  otId: null,
  requestId: null,
  language: "es",
  originChannel: "manual",
};
function processingStage(value: string) {
  const [name, step] = value.split(":");
  return (
    (
      {
        starting: "Preparando lectura",
        queued: "Esperando al procesador",
        reading: "Leyendo el original",
        saving: "Guardando resultados",
        review: "Lectura terminada",
        cancelled: "Cancelado",
      } as Record<string, string>
    )[name] ??
    (name === "llm"
      ? `Extrayendo ítems · bloque ${step}`
      : name === "pdf"
        ? `Leyendo PDF · página ${step}`
        : name === "audio"
          ? step === "normalizing"
            ? "Preparando audio"
            : "Transcribiendo audio"
          : value)
  );
}
function ContextFields({
  value,
  onChange,
  state,
  disabled = false,
}: {
  value: Context;
  onChange: (v: Context) => void;
  state: State;
  disabled?: boolean;
}) {
  return (
    <div className="intake-context-fields">
      <label>
        Canal de origen importado
        <select
          aria-label="Canal de origen importado"
          disabled={disabled}
          value={value.originChannel ?? "manual"}
          onChange={(e) =>
            onChange({
              ...value,
              originChannel: e.target.value as Context["originChannel"],
            })
          }
        >
          <option value="manual">Archivo o texto manual</option>
          <option value="whatsapp">WhatsApp importado</option>
          <option value="email">Correo importado</option>
          <option value="telefono">Teléfono / nota de voz</option>
          <option value="portal">Portal de proveedor</option>
        </select>
      </label>
      <label>
        Tipo de documento
        <select
          aria-label="Tipo de documento"
          value={value.purpose}
          disabled={disabled}
          onChange={(e) =>
            onChange({
              ...value,
              purpose: e.target.value as Context["purpose"],
            })
          }
        >
          <option value="auto">Clasificar con IA</option>
          <option value="request">Necesidad / requerimiento</option>
          <option value="quote">Respuesta / cotización</option>
        </select>
      </label>
      <label>
        Orden de trabajo
        <select
          aria-label="OT de la entrada"
          value={value.otId ?? ""}
          disabled={disabled}
          onChange={(e) =>
            onChange({
              ...value,
              otId: e.target.value || null,
              requestId: null,
            })
          }
        >
          <option value="">Asignar después de leer</option>
          {state.ots.map((o) => (
            <option key={o.id} value={o.id}>
              {o.code} · {o.client}
            </option>
          ))}
        </select>
      </label>
      <label>
        Solicitud y proveedor
        <select
          aria-label="Solicitud de la entrada"
          disabled={disabled || !value.otId}
          value={value.requestId ?? ""}
          onChange={(e) =>
            onChange({ ...value, requestId: e.target.value || null })
          }
        >
          <option value="">Sin asignar</option>
          {state.requests
            .filter((r) => r.otId === value.otId)
            .map((r) => (
              <option key={r.id} value={r.id}>
                {state.suppliers.find((p) => p.id === r.supplierId)?.name}
              </option>
            ))}
        </select>
      </label>
      <label>
        Idioma del audio
        <select
          aria-label="Idioma del audio"
          value={value.language}
          disabled={disabled}
          onChange={(e) =>
            onChange({
              ...value,
              language: e.target.value as Context["language"],
            })
          }
        >
          <option value="es">Español</option>
          <option value="auto">Detectar idioma</option>
          <option value="en">Inglés</option>
          <option value="pt">Portugués</option>
        </select>
      </label>
    </div>
  );
}
export function IntakeCenter({
  space,
  state,
  revision,
  canWrite,
  exampleMode,
  api,
  onApplied,
  onOpenResponse,
}: {
  space: "work" | "demo";
  state: State;
  revision: number;
  canWrite: boolean;
  exampleMode: boolean;
  api: Api;
  onApplied: () => Promise<void>;
  onOpenResponse: (messageId: string, otId: string) => void;
}) {
  const [sources, setSources] = useState<Source[]>([]),
    [sourceTotal, setSourceTotal] = useState(0),
    [sourceOffset, setSourceOffset] = useState(0),
    [sourceStatus, setSourceStatus] = useState("all"),
    [id, setId] = useState(""),
    [source, setSource] = useState<Source | null>(null),
    [rows, setRows] = useState<Row[]>([]),
    [total, setTotal] = useState(0),
    [offset, setOffset] = useState(0),
    [query, setQuery] = useState(""),
    [status, setStatus] = useState("all"),
    [selected, setSelected] = useState<Record<string, Row>>({}),
    [editing, setEditing] = useState<Row | null>(null),
    [create, setCreate] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [refresh, setRefresh] = useState(0),
    [context, setContext] = useState<Context>(emptyContext),
    [purpose, setPurpose] = useState<"request" | "quote">("quote"),
    [runs, setRuns] = useState<any[]>([]),
    [wide, setWide] = useState(false);
  const base = "/" + space + "/intakes";
  const mounted = useRef(true);
  const detailRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const reload = () => setRefresh((v) => v + 1);
  async function action(fn: () => Promise<void>) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await fn();
      reload();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    if (exampleMode) return;
    let alive = true;
    const load = async () => {
      try {
        const result = await api(
          `${base}?limit=20&offset=${sourceOffset}&status=${sourceStatus}`,
        );
        if (alive) {
          setSources(result.rows);
          setSourceTotal(result.total);
        }
      } catch (e: any) {
        if (alive) setError(e.message);
      }
    };
    load();
    const timer = setInterval(load, 5000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [space, sourceOffset, sourceStatus, refresh, exampleMode]);
  useEffect(() => {
    if (!id || exampleMode) {
      setSource(null);
      setRows([]);
      setTotal(0);
      return;
    }
    let alive = true;
    const load = async () => {
      try {
        const [entry, table, history] = await Promise.all([
          api(`${base}/${id}`),
          api(
            `${base}/${id}/rows?limit=25&offset=${offset}&query=${encodeURIComponent(query)}&status=${status}`,
          ),
          api(`${base}/${id}/runs`),
        ]);
        if (alive) {
          setSource(entry);
          setRows(table.rows);
          setTotal(table.total);
          setRuns(history);
        }
      } catch (e: any) {
        if (alive) setError(e.message);
      }
    };
    load();
    const timer = setInterval(load, 5000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [id, space, offset, query, status, refresh, exampleMode]);
  useEffect(() => {
    if (source) {
      setContext(source.context);
      if (source.context.purpose !== "auto") setPurpose(source.context.purpose);
    }
  }, [source?.id, source?.revision]);
  useEffect(() => {
    setId("");
    setSelected({});
    setEditing(null);
    setOffset(0);
    setCreate(false);
  }, [space]);
  useEffect(() => {
    if (!id || !wide || !window.matchMedia("(max-width: 760px)").matches)
      return;
    const frame = requestAnimationFrame(() => {
      detailRef.current?.focus({ preventScroll: true });
      detailRef.current?.scrollIntoView({ block: "start", behavior: "auto" });
    });
    return () => cancelAnimationFrame(frame);
  }, [id, wide]);
  const choose = (entry: Source) => {
    setNotice("");
    setError("");
    setRows([]);
    setTotal(0);
    setRuns([]);
    setId(entry.id);
    setSource(entry);
    setSelected({});
    setEditing(null);
    setOffset(0);
    setQuery("");
    setStatus("all");
    if (window.matchMedia("(max-width: 760px)").matches) setWide(true);
  };
  const picked = Object.values(selected),
    request = state.requests.find((r) => r.id === context.requestId);
  const issues = picked.flatMap((row) =>
    [
      ...(row.kind !== purpose
        ? ["Corrige el tipo de documento de esta fila"]
        : []),
      ...blockers(row.fields, purpose, request?.itemIds ?? []),
    ].map((message) => `Fila ${row.ordinal + 1}: ${message}`),
  );
  if (exampleMode)
    return (
      <section className="panel empty">
        <ScanLine size={34} />
        <h2>De la fuente a la cotización</h2>
        <p>
          Texto, PDF, foto, nota de voz y hojas de cálculo entran al mismo
          proceso. OCR, transcripción y clasificación generan propuestas con su
          fuente. Cada lectura se revisa antes de registrar ítems u ofertas.
        </p>
        <a href="/">
          Entrar con mi cuenta para procesar fuentes <ArrowUpRight size={15} />
        </a>
        <p className="muted">
          El ejemplo público conserva sus datos ficticios; no procesa ni guarda
          archivos.
        </p>
      </section>
    );
  return (
    <div className="intake-center">
      <section className="intake-intro">
        <div>
          <span className="eyebrow">UNA ENTRADA · UNA FUENTE TRAZABLE</span>
          <h2>Convierte documentos y conversaciones en ítems revisables.</h2>
          <p>
            Carga el original, observa su procesamiento y revisa la propuesta
            junto a la evidencia.
          </p>
        </div>
        <button
          className="primary"
          disabled={!canWrite || busy}
          onClick={() => setCreate(!create)}
        >
          <Upload size={17} />
          {create ? "Cerrar carga" : "Nueva entrada"}
        </button>
      </section>
      {error && (
        <div className="alert error" role="alert">
          {error}
          <button
            className="icon"
            aria-label="Cerrar error de entrada"
            onClick={() => setError("")}
          >
            <X size={16} />
          </button>
        </div>
      )}
      {notice && (
        <div className="alert success" role="status">
          <Check size={16} />
          {notice}
        </div>
      )}
      {create && (
        <SourceForm
          state={state}
          busy={busy}
          onSubmit={(values) =>
            action(async () => {
              let latest: Source | undefined;
              for (const value of values) {
                if (value.file) {
                  const body = new FormData();
                  body.append("file", value.file);
                  latest = await api(
                    `${base}/file?${new URLSearchParams({ title: value.title, context: JSON.stringify(value.context), key: value.key })}`,
                    body,
                  );
                } else
                  latest = await api(base + "/text", {
                    title: value.title,
                    text: value.text,
                    context: value.context,
                    key: value.key,
                  });
              }
              if (latest) {
                choose(latest);
                setCreate(false);
                setSourceOffset(0);
                setNotice(
                  `${values.length} fuente(s) recibidas. Puedes continuar trabajando mientras se procesan.`,
                );
              }
            })
          }
        />
      )}
      {source && (
        <button
          className="intake-wide-toggle"
          aria-pressed={wide}
          onClick={() => setWide(!wide)}
        >
          {wide ? "Mostrar lista de fuentes" : "Ampliar tabla y revisión"}
          <ScanLine size={15} />
        </button>
      )}
      <div className={`intake-workspace ${wide ? "intake-wide" : ""}`}>
        <aside className="panel intake-source-list">
          <div className="section-title">
            <div>
              <h2>Fuentes recibidas</h2>
              <small>{sourceTotal} en este espacio</small>
            </div>
            <button
              className="icon"
              aria-label="Actualizar entradas"
              onClick={reload}
            >
              <RefreshCw size={16} />
            </button>
          </div>
          <label className="intake-list-filter">
            Mostrar
            <select
              aria-label="Estado de fuentes"
              value={sourceStatus}
              onChange={(e) => {
                setSourceStatus(e.target.value);
                setSourceOffset(0);
              }}
            >
              <option value="all">Todos los estados</option>
              {["queued", "running", "succeeded", "failed", "cancelled"].map(
                (value) => (
                  <option key={value} value={value}>
                    {labels[value]}
                  </option>
                ),
              )}
            </select>
          </label>
          {sources.map((entry) => (
            <button
              key={entry.id}
              className={`intake-source ${id === entry.id ? "selected" : ""}`}
              disabled={busy}
              onClick={() => choose(entry)}
            >
              <FileText size={20} />
              <span>
                <strong>{entry.title}</strong>
                <small title={entry.filename}>{entry.filename}</small>
                <span className={`badge ${tone(entry.status)}`}>
                  {labels[entry.status]}
                  {entry.status === "running" ? ` · ${entry.progress}%` : ""}
                </span>
              </span>
            </button>
          ))}
          {!sources.length && (
            <p className="empty-text">
              No hay fuentes con este estado. Empieza con «Nueva entrada».
            </p>
          )}
          <div className="intake-pagination">
            <button
              className="icon"
              aria-label="Fuentes anteriores"
              disabled={sourceOffset === 0}
              onClick={() => setSourceOffset(Math.max(0, sourceOffset - 20))}
            >
              <ChevronLeft size={17} />
            </button>
            <small>
              {sourceTotal
                ? `${sourceOffset + 1}–${Math.min(sourceOffset + 20, sourceTotal)} de ${sourceTotal}`
                : "0 fuentes"}
            </small>
            <button
              className="icon"
              aria-label="Fuentes siguientes"
              disabled={sourceOffset + 20 >= sourceTotal}
              onClick={() => setSourceOffset(sourceOffset + 20)}
            >
              <ChevronRight size={17} />
            </button>
          </div>
        </aside>
        <div className="intake-detail">
          {source ? (
            <>
              <section
                className="panel intake-source-summary"
                ref={detailRef}
                tabIndex={-1}
                aria-label="Revisión de fuente original"
              >
                <div className="section-title">
                  <div>
                    <span className="eyebrow">ORIGINAL CONSERVADO</span>
                    <h2>{source.title}</h2>
                    <small>
                      {source.filename} · {(source.size / 1024).toFixed(1)} KiB
                      · {date(source.created_at)}
                    </small>
                  </div>
                  <span className={`badge ${tone(source.status)}`}>
                    {labels[source.status]}
                  </span>
                </div>
                {["queued", "running"].includes(source.status) && (
                  <div className="intake-progress">
                    <progress max={100} value={source.progress} />
                    <span>
                      {source.progress}% · {processingStage(source.stage)} ·
                      Puedes salir de esta vista.
                    </span>
                  </div>
                )}
                {source.error && (
                  <div className="intake-processing-error">
                    <AlertTriangle size={18} />
                    <p>{source.error}</p>
                  </div>
                )}
                <div className="intake-original-actions">
                  <a
                    href={`/api${base}/${id}/file`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Abrir original <ArrowUpRight size={14} />
                  </a>
                  <small>Intentos: {runs.length}</small>
                  {["queued", "running"].includes(source.status) ? (
                    <button
                      disabled={!canWrite || busy}
                      onClick={() =>
                        action(async () => {
                          await api(`${base}/${id}/control`, {
                            action: "cancel",
                          });
                          setNotice(
                            "Procesamiento cancelado; el original permanece guardado.",
                          );
                        })
                      }
                    >
                      Cancelar procesamiento
                    </button>
                  ) : (
                    <button
                      disabled={!canWrite || busy}
                      onClick={() =>
                        action(async () => {
                          await api(`${base}/${id}/control`, {
                            action: "retry",
                          });
                          setSelected({});
                          setEditing(null);
                          setNotice(
                            "Nuevo intento en cola. Los intentos anteriores se conservan.",
                          );
                        })
                      }
                    >
                      <RefreshCw size={14} />
                      Procesar de nuevo
                    </button>
                  )}
                </div>
                <div className="intake-response-status">
                  <span
                    className={`badge ${source.response_message_id ? "info" : "amber"}`}
                  >
                    {source.response_message_id ? (
                      <CheckCircle2 size={15} />
                    ) : (
                      <FileText size={15} />
                    )}
                    {source.response_message_id
                      ? "Respuesta registrada en la solicitud"
                      : source.context.purpose === "quote"
                        ? "Original guardado · respuesta sin registrar"
                        : "Original disponible para revisar"}
                  </span>
                  {source.response_message_id ? (
                    <>
                      <p>
                        La respuesta y su adjunto ya aparecen en la Bandeja. La
                        cobertura depende de las ofertas y su revisión técnica.
                      </p>
                      <button
                        disabled={busy}
                        onClick={() =>
                          action(async () => {
                            await onApplied();
                            if (mounted.current)
                              onOpenResponse(
                                source.response_message_id!,
                                source.context.otId!,
                              );
                          })
                        }
                      >
                        Ver respuesta en Bandeja <ArrowUpRight size={15} />
                      </button>
                    </>
                  ) : source.context.purpose === "quote" &&
                    source.context.requestId ? (
                    <>
                      <p>
                        {
                          state.suppliers.find(
                            (p) =>
                              p.id ===
                              state.requests.find(
                                (r) => r.id === source.context.requestId,
                              )?.supplierId,
                          )?.name
                        }
                        {" · "}Confirma el original para indicar que este
                        proveedor respondió, incluso si dice «no disponible» o
                        no tiene precios.
                      </p>
                      <button
                        disabled={
                          !canWrite ||
                          busy ||
                          !["succeeded", "failed"].includes(source.status)
                        }
                        onClick={() =>
                          action(async () => {
                            await api(`${base}/${id}/response`, {
                              key: crypto.randomUUID(),
                              revision,
                              sourceRevision: source.revision,
                            });
                            if (mounted.current) await onApplied();
                            setNotice(
                              "Respuesta registrada con el original. No se crearon ofertas ni se aprobó cobertura.",
                            );
                          })
                        }
                      >
                        <Check size={15} /> Registrar respuesta recibida
                      </button>
                      <small>
                        La fecha corresponde al registro en HPI. Las ofertas se
                        registran aparte, desde la tabla.
                      </small>
                    </>
                  ) : (
                    <p>
                      Para registrar una respuesta del proveedor, guarda abajo
                      el tipo «Respuesta / cotización», la OT y su solicitud.
                      Los requerimientos se aplican como ítems desde la tabla.
                    </p>
                  )}
                </div>
                <details className="intake-context">
                  <summary>OT, proveedor y clasificación del documento</summary>
                  <ContextFields
                    value={context}
                    onChange={setContext}
                    state={state}
                    disabled={
                      !canWrite ||
                      busy ||
                      source.status === "running" ||
                      !!source.response_message_id
                    }
                  />
                  <button
                    disabled={
                      !canWrite ||
                      busy ||
                      source.status === "running" ||
                      !!source.response_message_id
                    }
                    onClick={() =>
                      action(async () => {
                        await api(
                          `${base}/${id}/context`,
                          { revision: source.revision, context },
                          "PATCH",
                        );
                        setNotice(
                          "Contexto guardado. No se asignaron identidades por similitud.",
                        );
                      })
                    }
                  >
                    Guardar contexto
                  </button>
                </details>
              </section>
              <section className="panel intake-table-panel">
                <div className="section-title">
                  <div>
                    <h2>Tabla estandarizada</h2>
                    <p>
                      {total} filas con procedencia · lectura y equivalencia se
                      revisan por separado.
                    </p>
                  </div>
                  {source.status === "succeeded" && (
                    <div className="actions">
                      <a
                        href={`/api${base}/${id}/export?${new URLSearchParams({ format: "csv", query, status })}`}
                      >
                        <Download size={14} />
                        CSV
                      </a>
                      <a
                        href={`/api${base}/${id}/export?${new URLSearchParams({ format: "json", query, status })}`}
                      >
                        JSON
                      </a>
                    </div>
                  )}
                </div>
                <div className="matrix-tools">
                  <label className="search">
                    <Search size={16} />
                    <input
                      aria-label="Buscar filas extraídas"
                      value={query}
                      placeholder="Referencia o descripción…"
                      onChange={(e) => {
                        setQuery(e.target.value);
                        setOffset(0);
                      }}
                    />
                  </label>
                  <select
                    aria-label="Estado de filas extraídas"
                    value={status}
                    onChange={(e) => {
                      setStatus(e.target.value);
                      setOffset(0);
                    }}
                  >
                    {["all", "proposed", "applied", "rejected"].map((v) => (
                      <option key={v} value={v}>
                        {v === "all" ? "Todas las filas" : labels[v]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="intake-bulk">
                  {picked.length > 0 && (
                    <button disabled={busy} onClick={() => setSelected({})}>
                      Limpiar selección
                    </button>
                  )}
                  <strong>{picked.length} seleccionadas</strong>
                  <button
                    disabled={!canWrite || busy || !picked.length}
                    onClick={() =>
                      action(async () => {
                        const result = await api(`${base}/${id}/review`, {
                          sourceRevision: source.revision,
                          readingReviewed: true,
                          rows: picked.map((r) => ({
                            id: r.id,
                            revision: r.revision,
                          })),
                        });
                        setSelected(
                          Object.fromEntries(
                            result.rows.map((r: Row) => [r.id, r]),
                          ),
                        );
                        setNotice(
                          "Lectura validada por ti. La equivalencia técnica conserva su estado.",
                        );
                      })
                    }
                  >
                    <CheckCircle2 size={15} />
                    Validar lectura de selección
                  </button>
                  <select
                    aria-label="Tipo de registro de selección"
                    value={purpose}
                    onChange={(e) =>
                      setPurpose(e.target.value as "request" | "quote")
                    }
                  >
                    <option value="quote">Registrar ofertas</option>
                    <option value="request">Crear ítems requeridos</option>
                  </select>
                  <button
                    className="primary"
                    disabled={
                      !canWrite ||
                      busy ||
                      !picked.length ||
                      !!issues.length ||
                      source.status !== "succeeded"
                    }
                    onClick={() =>
                      action(async () => {
                        const result = await api(`${base}/${id}/apply`, {
                          key: crypto.randomUUID(),
                          revision,
                          sourceRevision: source.revision,
                          purpose,
                          rows: picked.map((r) => ({
                            id: r.id,
                            revision: r.revision,
                          })),
                        });
                        setSelected({});
                        setEditing(null);
                        if (mounted.current) await onApplied();
                        setNotice(
                          `${result.applied} fila(s) registradas en la OT con historial y fuente.`,
                        );
                      })
                    }
                  >
                    {purpose === "quote" ? "Registrar ofertas" : "Crear ítems"}{" "}
                    <ArrowUpRight size={15} />
                  </button>
                </div>
                <p className="intake-review-hint">
                  Validar lectura confirma que contrastaste las filas
                  seleccionadas con su evidencia. Hasta 100 filas por lote. La
                  selección se conserva al cambiar de página.
                </p>
                {picked.length > 0 && issues.length > 0 && (
                  <details className="intake-blockers">
                    <summary>
                      {issues.length} condiciones pendientes antes de registrar
                    </summary>
                    <ul>
                      {issues.slice(0, 20).map((message, index) => (
                        <li key={index}>{message}</li>
                      ))}
                    </ul>
                    {issues.length > 20 && (
                      <small>
                        Revisa las demás filas seleccionadas para ver sus
                        condiciones.
                      </small>
                    )}
                  </details>
                )}
                <div className="table-scroll">
                  <table className="intake-table">
                    <thead>
                      <tr>
                        <th>
                          <input
                            type="checkbox"
                            aria-label="Seleccionar propuestas de esta página"
                            checked={
                              rows.some((r) => r.status === "proposed") &&
                              rows
                                .filter((r) => r.status === "proposed")
                                .every((r) => !!selected[r.id])
                            }
                            disabled={!canWrite || busy}
                            onChange={(e) => {
                              const next = { ...selected };
                              for (const row of rows.filter(
                                (r) => r.status === "proposed",
                              )) {
                                if (
                                  e.target.checked &&
                                  Object.keys(next).length < 100
                                )
                                  next[row.id] = row;
                                else if (!e.target.checked) delete next[row.id];
                              }
                              setSelected(next);
                            }}
                          />
                        </th>
                        <th>Ítem / descripción</th>
                        <th>Cantidad</th>
                        <th>Precio unitario</th>
                        <th>Revisión</th>
                        <th>Procedencia</th>
                        <th>Acción</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row) => (
                        <tr
                          key={row.id}
                          className={selected[row.id] ? "is-selected" : ""}
                        >
                          <td>
                            <input
                              type="checkbox"
                              aria-label={`Seleccionar fila ${row.ordinal + 1}`}
                              checked={!!selected[row.id]}
                              disabled={
                                !canWrite ||
                                row.status !== "proposed" ||
                                busy ||
                                (!selected[row.id] && picked.length >= 100)
                              }
                              onChange={(e) => {
                                const next = { ...selected };
                                if (e.target.checked) next[row.id] = row;
                                else delete next[row.id];
                                setSelected(next);
                              }}
                            />
                          </td>
                          <td>
                            <small>
                              #{row.ordinal + 1} · {labels[row.kind]}
                            </small>
                            <strong>
                              {row.fields.reference ??
                                "Referencia por precisar"}
                            </strong>
                            <p>{row.fields.description}</p>
                            <span className={`badge ${tone(row.status)}`}>
                              {labels[row.status]}
                            </span>
                          </td>
                          <td>
                            {row.fields.quantity ?? "Por precisar"}
                            <small>
                              {row.fields.unit ?? "Unidad pendiente"}
                            </small>
                          </td>
                          <td>
                            {row.fields.unitPrice ?? "Sin precio"}
                            <small>
                              {row.fields.currency ?? "Moneda pendiente"}
                            </small>
                          </td>
                          <td>
                            <span
                              className={`badge ${row.fields.readingReviewed ? "info" : "amber"}`}
                            >
                              {row.fields.readingReviewed
                                ? "Lectura validada"
                                : "Revisar lectura"}
                            </span>
                            <small>
                              {row.fields.technicalReviewed
                                ? "Equivalencia revisada"
                                : "Equivalencia pendiente"}
                            </small>
                            {row.flags.filter(
                              (flag) => flag !== "exact_reference_suggestion",
                            ).length > 0 && (
                              <small className="intake-warning">
                                {
                                  row.flags.filter(
                                    (flag) =>
                                      flag !== "exact_reference_suggestion",
                                  ).length
                                }{" "}
                                aviso(s) de extracción original
                              </small>
                            )}
                          </td>
                          <td>
                            {labels[row.evidence.method] ?? row.evidence.method}
                            <small>
                              {row.evidence.page
                                ? `Página ${row.evidence.page}`
                                : row.evidence.startMs !== null
                                  ? `${stamp(row.evidence.startMs)}–${stamp(row.evidence.endMs)}`
                                  : `Segmento ${row.evidence.segment + 1}`}
                            </small>
                          </td>
                          <td>
                            <button
                              disabled={busy}
                              onClick={() => setEditing(row)}
                            >
                              {row.status === "proposed" && canWrite
                                ? "Revisar"
                                : "Ver detalle"}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {!rows.length && (
                  <div className="empty">
                    <ScanLine />
                    <h3>
                      {source.status === "succeeded"
                        ? "No hay filas con este filtro"
                        : "Las filas aparecerán al terminar el procesamiento"}
                    </h3>
                    <p>
                      {source.status === "succeeded"
                        ? "Prueba otra búsqueda o revisa el original si no contiene ítems."
                        : "El original y cada intento se conservan aunque cierres esta vista."}
                    </p>
                  </div>
                )}
                <div className="intake-pagination">
                  <button
                    disabled={offset === 0}
                    onClick={() => setOffset(Math.max(0, offset - 25))}
                  >
                    <ChevronLeft size={15} />
                    Anterior
                  </button>
                  <span>
                    {total
                      ? `${offset + 1}–${Math.min(offset + 25, total)} de ${total}`
                      : "0 filas"}
                  </span>
                  <button
                    disabled={offset + 25 >= total}
                    onClick={() => setOffset(offset + 25)}
                  >
                    Siguiente
                    <ChevronRight size={15} />
                  </button>
                </div>
              </section>
              {editing && (
                <RowEditor
                  key={editing.id + ":" + editing.revision}
                  row={editing}
                  source={source}
                  state={state}
                  space={space}
                  busy={busy}
                  canWrite={canWrite}
                  api={api}
                  close={() => setEditing(null)}
                  onSave={(fields, kind) =>
                    action(async () => {
                      const updated = await api(
                        `/${space}/intake-rows/${editing.id}`,
                        { revision: editing.revision, fields, kind },
                        "PATCH",
                      );
                      setEditing(updated);
                      if (selected[updated.id])
                        setSelected((old) => ({
                          ...old,
                          [updated.id]: updated,
                        }));
                      setNotice(
                        "Lectura y correcciones guardadas con usuario, antes y después.",
                      );
                    })
                  }
                  onStatus={(value) =>
                    action(async () => {
                      await api(`/${space}/intake-rows/${editing.id}/status`, {
                        revision: editing.revision,
                        status: value,
                      });
                      setSelected((old) => {
                        const next = { ...old };
                        delete next[editing.id];
                        return next;
                      });
                      setEditing(null);
                      setNotice(
                        value === "rejected"
                          ? "Propuesta descartada. Puedes restaurarla desde el filtro de descartados."
                          : "Propuesta restaurada.",
                      );
                    })
                  }
                />
              )}
              <details className="panel intake-run-history">
                <summary>
                  <History size={16} />
                  Historial de procesamiento · {runs.length} intento(s)
                </summary>
                {runs.map((run) => (
                  <div key={run.id}>
                    <strong>
                      Intento {run.attempt} · {labels[run.status] ?? run.status}
                    </strong>
                    <small>
                      {date(run.created_at)} · {run.rows} filas · {run.segments}{" "}
                      segmentos
                    </small>
                    <p>
                      {run.error ??
                        (run.profile?.model
                          ? `Modelo: ${run.profile.model}`
                          : "Lectura local")}
                    </p>
                    <details>
                      <summary>Perfil y métricas de este intento</summary>
                      <pre>
                        {JSON.stringify(
                          { profile: run.profile, metrics: run.metrics },
                          null,
                          2,
                        )}
                      </pre>
                    </details>
                    <div className="actions wrap">
                      {[
                        ["rows", "Filas históricas"],
                        ["chunks", "Propuestas del modelo"],
                        ["calls", "Entradas y respuestas IA"],
                      ].map(([section, label]) => (
                        <a
                          key={section}
                          target="_blank"
                          rel="noreferrer"
                          href={`/api${base}/${id}/runs/${run.id}/trace?section=${section}&limit=10&offset=0`}
                        >
                          {label} · JSON <ArrowUpRight size={12} />
                        </a>
                      ))}
                    </div>
                  </div>
                ))}
                <small>SHA-256 del original: {source.sha256}</small>
              </details>
            </>
          ) : (
            <section className="panel empty">
              <ScanLine size={32} />
              <h2>Conserva el contexto desde el inicio</h2>
              <p>
                Selecciona una fuente o carga un mensaje, PDF, fotografía, nota
                de voz o tabla. La IA propone; ventas revisa y registra.
              </p>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
type Submission = {
  title: string;
  text?: string;
  file?: File;
  context: Context;
  key: string;
};
function SourceForm({
  state,
  busy,
  onSubmit,
}: {
  state: State;
  busy: boolean;
  onSubmit: (v: Submission[]) => void;
}) {
  const [mode, setMode] = useState("text"),
    [title, setTitle] = useState(""),
    [text, setText] = useState(""),
    [files, setFiles] = useState<{ file: File; key: string }[]>([]),
    [context, setContext] = useState<Context>(emptyContext);
  const textKey = useRef(crypto.randomUUID());
  return (
    <form
      className="panel intake-new"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(
          mode === "text"
            ? [
                {
                  title: title || "Mensaje recibido",
                  text,
                  context,
                  key: textKey.current,
                },
              ]
            : files.map(({ file, key }) => ({
                title: file.name,
                file,
                context,
                key,
              })),
        );
      }}
    >
      <div className="section-title">
        <div>
          <h2>Nueva entrada</h2>
          <p>
            Los archivos se procesan de forma local. Asigna contexto conocido o
            complétalo al revisar.
          </p>
        </div>
        <div className="view-toggle">
          <button
            type="button"
            aria-pressed={mode === "text"}
            onClick={() => setMode("text")}
          >
            <FileText size={15} />
            Pegar texto
          </button>
          <button
            type="button"
            aria-pressed={mode === "files"}
            onClick={() => setMode("files")}
          >
            <Upload size={15} />
            Archivos / audio
          </button>
        </div>
      </div>
      <ContextFields
        value={context}
        onChange={setContext}
        state={state}
        disabled={busy}
      />
      {mode === "text" ? (
        <>
          <label>
            Título
            <input
              aria-label="Título de entrada"
              maxLength={180}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                textKey.current = crypto.randomUUID();
              }}
              placeholder="Ej. Respuesta de proveedor · OT-2401"
            />
          </label>
          <label>
            Texto original
            <textarea
              aria-label="Texto original de entrada"
              required
              maxLength={500000}
              rows={6}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                textKey.current = crypto.randomUUID();
              }}
              placeholder="Pega el mensaje completo, con cantidades, unidades y condiciones tal como lo recibiste."
            />
          </label>
        </>
      ) : (
        <label className="intake-upload">
          <Upload size={28} />
          <strong>Seleccionar archivos</strong>
          <input
            aria-label="Archivos de entrada"
            type="file"
            multiple
            accept=".txt,.pdf,.png,.jpg,.jpeg,.webp,.wav,.mp3,.ogg,.opus,.webm,.m4a,.mp4,.mov,.csv,.tsv,.xlsx"
            onChange={(e) =>
              setFiles(
                Array.from(e.target.files ?? []).map((file) => ({
                  file,
                  key: crypto.randomUUID(),
                })),
              )
            }
          />
          <small>
            PDF, foto, nota de voz, audio/video y CSV/TSV/XLSX · hasta 64 MiB
            por archivo.
          </small>
          {files.map(({ file, key }) => (
            <span key={key}>
              {file.name} · {(file.size / 1024).toFixed(1)} KiB
            </span>
          ))}
        </label>
      )}
      <div className="actions">
        <button
          className="primary"
          disabled={busy || (mode === "text" ? !text.trim() : !files.length)}
        >
          {busy ? "Recibiendo…" : "Guardar y procesar"}
          <ArrowUpRight size={15} />
        </button>
        <small>
          Importar una conversación no activa una conexión automática con
          WhatsApp o correo.
        </small>
      </div>
    </form>
  );
}
function RowEditor({
  row,
  source,
  state,
  space,
  busy,
  canWrite,
  api,
  close,
  onSave,
  onStatus,
}: {
  row: Row;
  source: Source;
  state: State;
  space: string;
  busy: boolean;
  canWrite: boolean;
  api: Api;
  close: () => void;
  onSave: (fields: ReviewedFields, kind: string) => void;
  onStatus: (status: string) => void;
}) {
  const [fields, setFields] = useState<ReviewedFields>(
      structuredClone(row.fields),
    ),
    [kind, setKind] = useState(row.kind),
    [segments, setSegments] = useState<any[]>([]),
    [formError, setFormError] = useState("");
  const editorRef = useRef<HTMLElement>(null);
  useEffect(() => {
    editorRef.current?.focus({ preventScroll: true });
    editorRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [row.id]);
  const prefix = `/api/${space}/intakes/${source.id}`,
    request = state.requests.find((r) => r.id === source.context.requestId),
    items = state.items.filter(
      (i) =>
        i.otId === source.context.otId &&
        (!request || request.itemIds.includes(i.id)),
    );
  useEffect(() => {
    let alive = true;
    api(
      `/${space}/intakes/${source.id}/runs/${row.run_id}/segments?limit=100&offset=${row.evidence.segment}`,
    )
      .then((value) => {
        if (alive) setSegments(value);
      })
      .catch(() => {
        if (alive) setSegments([]);
      });
    return () => {
      alive = false;
    };
  }, [row.id]);
  const change = (key: keyof ReviewedFields, value: unknown) =>
    setFields((old) => ({ ...old, [key]: value }));
  const readingConfidence =
    row.evidence.sourceConfidence ??
    segments.find((segment) => segment.ordinal === row.evidence.segment)
      ?.confidence ??
    null;
  const tableOrigin =
    row.evidence.method === "table"
      ? tableOriginLabel(
          segments.find((segment) => segment.ordinal === row.evidence.segment)
            ?.metadata,
        )
      : null;
  return (
    <section
      className="panel intake-row-editor"
      ref={editorRef}
      tabIndex={-1}
      aria-label={`Revisar fila ${row.ordinal + 1}`}
    >
      <div className="section-title">
        <div>
          <span className="eyebrow">REVISIÓN CON EVIDENCIA</span>
          <h2>
            Fila {row.ordinal + 1} · {row.fields.reference ?? "Sin referencia"}
          </h2>
          <p>
            Los campos vacíos siguen pendientes; corregirlos conserva el
            original.
          </p>
        </div>
        <button
          className="icon"
          aria-label="Cerrar revisión de fila"
          disabled={busy}
          onClick={close}
        >
          <X size={18} />
        </button>
      </div>
      <div className="intake-review-grid">
        <div className="intake-evidence">
          <h3>Fuente de esta lectura</h3>
          <span className="badge info">
            {labels[row.evidence.method]}{" "}
            {row.evidence.page ? `· Página ${row.evidence.page}` : ""}
          </span>
          {tableOrigin && <p>{tableOrigin}</p>}
          <blockquote>{row.evidence.quote}</blockquote>
          {readingConfidence !== null && (
            <p>
              Confianza del motor de lectura:{" "}
              {Math.round(readingConfidence * 100)} %. Necesita contraste con el
              original.
            </p>
          )}
          {segments.find((s) => s.ordinal === row.evidence.segment)
            ?.hasPreview && (
            <img
              src={`${prefix}/runs/${row.run_id}/segments/${row.evidence.segment}/preview`}
              alt={`Página o fotografía de la fila ${row.ordinal + 1}`}
            />
          )}{" "}
          {source.mime.startsWith("audio/") && (
            <audio
              controls
              src={`${prefix}/file${row.evidence.startMs !== null ? "#t=" + row.evidence.startMs / 1000 : ""}`}
            />
          )}{" "}
          {source.mime.startsWith("video/") && (
            <video
              controls
              src={`${prefix}/file${row.evidence.startMs !== null ? "#t=" + row.evidence.startMs / 1000 : ""}`}
            />
          )}{" "}
          {row.evidence.startMs !== null && (
            <small>
              Segmento: {stamp(row.evidence.startMs)}–
              {stamp(row.evidence.endMs)}
            </small>
          )}
          <details>
            <summary>Ver texto completo del segmento</summary>
            <pre>
              {segments.find((s) => s.ordinal === row.evidence.segment)?.text ??
                "Consulta el original para contrastar la lectura."}
            </pre>
          </details>
          {segments.find((s) => s.ordinal === row.evidence.segment)?.metadata
            ?.utterances?.length > 0 && (
            <details>
              <summary>Frases y tiempos originales</summary>
              {segments
                .find((s) => s.ordinal === row.evidence.segment)
                .metadata.utterances.map((u: any, index: number) => (
                  <p key={index}>
                    <small>
                      {stamp(u.startMs)}–{stamp(u.endMs)}
                    </small>{" "}
                    {u.text}
                  </p>
                ))}
            </details>
          )}
          <a href={`${prefix}/file`} target="_blank" rel="noreferrer">
            Abrir original <ArrowUpRight size={14} />
          </a>
          {row.flags.length > 0 && (
            <details>
              <summary>Indicadores de lectura ({row.flags.length})</summary>
              <p>
                Describen la extracción original. Las correcciones posteriores
                conservan su historial y se muestran en los campos revisados.
              </p>
              <ul>
                {row.flags.map((flag) => (
                  <li key={flag}>
                    {(
                      {
                        ocr_reading:
                          "Lectura mediante OCR: confirma cifras y referencias",
                        asr_reading:
                          "Lectura mediante transcripción: escucha el audio",
                        asr_low_confidence: "Transcripción con baja confianza",
                        ocr_low_confidence: "OCR con baja confianza",
                        possible_duplicate: "Posible fila repetida",
                        exact_reference_suggestion:
                          "Coincidencia exacta propuesta; requiere confirmación",
                        quantity_numeric_not_literal:
                          "Cantidad no normalizada; revisar el texto",
                        quantity_context_ambiguous:
                          "Cantidad sin respaldo claro en su contexto; revisar el original",
                        price_numeric_not_literal:
                          "Precio no normalizado; revisar el texto",
                        quantity_outside_quote:
                          "Cantidad fuera de la cita: revisar el segmento completo",
                        price_outside_quote:
                          "Precio fuera de la cita: revisar el segmento completo",
                        reference_outside_quote:
                          "Referencia fuera de la cita: revisar el segmento completo",
                      } as Record<string, string>
                    )[flag] ?? flag}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const normalized = { ...fields };
            setFormError("");
            for (const key of ["quantity", "unitPrice"] as const) {
              if (normalized[key] !== null) {
                const parsed = normalizeDecimal(normalized[key]);
                if (parsed.value === null) {
                  setFormError(
                    `Revisa ${key === "quantity" ? "la cantidad" : "el precio"}: usa un decimal claro, por ejemplo 2,5 o 2.50; no se adivinan separadores ambiguos.`,
                  );
                  return;
                }
                normalized[key] = parsed.value;
              }
            }
            setFields(normalized);
            onSave(normalized, kind);
          }}
        >
          {formError && (
            <p className="error" role="alert">
              {formError}
            </p>
          )}
          <fieldset disabled={!canWrite || busy || row.status !== "proposed"}>
            <div className="intake-field-grid">
              <label>
                Tipo de fila
                <select
                  aria-label="Tipo de fila extraída"
                  value={kind}
                  onChange={(e) => setKind(e.target.value)}
                >
                  {["quote", "request", "other"].map((v) => (
                    <option key={v} value={v}>
                      {labels[v]}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Categoría
                <select
                  aria-label="Categoría de la fila"
                  value={fields.category}
                  onChange={(e) => change("category", e.target.value)}
                >
                  {["repuesto", "consumible", "servicio", "equipo", "otro"].map(
                    (v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ),
                  )}
                </select>
              </label>
              <label>
                Referencia
                <input
                  aria-label="Referencia de la fila"
                  value={fields.reference ?? ""}
                  onChange={(e) => change("reference", e.target.value || null)}
                />
              </label>
              <label>
                Ítem de la solicitud
                <select
                  aria-label="Ítem vinculado a la fila"
                  value={fields.matchedItemId ?? ""}
                  onChange={(e) =>
                    change("matchedItemId", e.target.value || null)
                  }
                >
                  <option value="">Sin vínculo confirmado</option>
                  {items.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.code} · {i.description}
                    </option>
                  ))}
                </select>
              </label>
              <label className="full">
                Descripción
                <textarea
                  required
                  rows={2}
                  value={fields.description}
                  onChange={(e) => change("description", e.target.value)}
                />
              </label>
              <label>
                Cantidad
                <input
                  aria-label="Cantidad de la fila"
                  inputMode="decimal"
                  placeholder="Ej. 2.5"
                  value={fields.quantity ?? ""}
                  onChange={(e) => change("quantity", e.target.value || null)}
                />
              </label>
              <label>
                Unidad
                <input
                  aria-label="Unidad de la fila"
                  value={fields.unit ?? ""}
                  onChange={(e) => change("unit", e.target.value || null)}
                />
              </label>
              <label>
                Precio unitario
                <input
                  aria-label="Precio unitario de la fila"
                  inputMode="decimal"
                  value={fields.unitPrice ?? ""}
                  onChange={(e) => change("unitPrice", e.target.value || null)}
                />
              </label>
              <label>
                Moneda
                <select
                  aria-label="Moneda de la fila"
                  value={fields.currency ?? ""}
                  onChange={(e) => change("currency", e.target.value || null)}
                >
                  <option value="">Por precisar</option>
                  {["PEN", "USD", "EUR"].map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Impuestos
                <select
                  aria-label="Impuestos de la fila"
                  value={fields.tax}
                  onChange={(e) => change("tax", e.target.value)}
                >
                  <option value="no_indicado">No indicados</option>
                  <option value="incluido">Incluidos</option>
                  <option value="excluido">No incluidos</option>
                </select>
              </label>
              <label>
                Plazo · días
                <input
                  aria-label="Plazo de la fila"
                  type="number"
                  min={0}
                  max={3650}
                  value={fields.leadDays ?? ""}
                  onChange={(e) =>
                    change(
                      "leadDays",
                      e.target.value === "" ? null : Number(e.target.value),
                    )
                  }
                />
              </label>
              <label>
                Vigencia hasta
                <input
                  aria-label="Vigencia de la fila"
                  type="date"
                  value={fields.validUntil ?? ""}
                  onChange={(e) => change("validUntil", e.target.value || null)}
                />
              </label>
            </div>
            <label className="checkline">
              <input
                type="checkbox"
                aria-label="Confirmar lectura de la fila"
                checked={fields.readingReviewed}
                onChange={(e) => change("readingReviewed", e.target.checked)}
              />
              Contrasté la lectura y sus valores con la evidencia.
            </label>
            <label className="checkline">
              <input
                type="checkbox"
                aria-label="Confirmar equivalencia técnica de la fila"
                checked={fields.technicalReviewed}
                onChange={(e) => change("technicalReviewed", e.target.checked)}
              />
              Revisé la equivalencia técnica con el ítem requerido.
            </label>
            <button className="primary">
              <Check size={15} />
              Guardar revisión
            </button>
          </fieldset>
          <div className="actions">
            <button
              type="button"
              disabled={!canWrite || busy || row.status === "applied"}
              onClick={() =>
                onStatus(row.status === "rejected" ? "proposed" : "rejected")
              }
            >
              {row.status === "rejected"
                ? "Restaurar propuesta"
                : "Descartar propuesta"}
            </button>
            <button type="button" disabled={busy} onClick={close}>
              Cerrar detalle
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
