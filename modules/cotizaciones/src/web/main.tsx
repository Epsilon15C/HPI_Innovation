import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  Grid2X2,
  Inbox,
  Clock3,
  Users,
  History,
  Plug,
  Plus,
  Search,
  Bell,
  ArrowUpRight,
  ChevronRight,
  LogOut,
  ShieldCheck,
  FileText,
  Paperclip,
  Check,
  Copy,
  X,
  Menu,
  Download,
  RefreshCw,
  UserRound,
  ArrowLeft,
} from "lucide-react";
import {
  cell,
  coverage,
  emptyState,
  followup,
  type State,
  type Command,
} from "../shared/domain";
import "./style.css";
type Me = {
  id: string;
  username: string;
  name: string;
  role: "admin" | "sales" | "viewer";
  must_change: boolean;
};
type Space = "demo" | "work";
type View =
  | "Resumen"
  | "Cotizaciones"
  | "Bandeja"
  | "Seguimiento"
  | "Proveedores"
  | "Historial"
  | "Integraciones"
  | "Usuarios";
const nav = [
  ["Resumen", LayoutDashboard],
  ["Cotizaciones", Grid2X2],
  ["Bandeja", Inbox],
  ["Seguimiento", Clock3],
  ["Proveedores", Users],
  ["Historial", History],
  ["Integraciones", Plug],
] as const;
const money = (n: number, c: string) =>
  new Intl.NumberFormat("es-PE", { style: "currency", currency: c }).format(n);
const when = (v: string) =>
  new Intl.DateTimeFormat("es-PE", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Lima",
  }).format(new Date(v));
const day = (n = 0) =>
  new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
async function api(path: string, body?: unknown, method?: string) {
  const r = await fetch("/api" + path, {
    method: method ?? (body ? "POST" : "GET"),
    headers:
      body instanceof FormData
        ? undefined
        : body
          ? { "Content-Type": "application/json" }
          : undefined,
    body:
      body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
  });
  const data = await r.json();
  if (!r.ok) {
    if (r.status === 401) window.dispatchEvent(new Event("auth-expired"));
    throw new Error(data.error ?? "No se pudo completar la acción");
  }
  return data;
}
function download(name: string, value: unknown) {
  const u = URL.createObjectURL(
    new Blob([JSON.stringify(value, null, 2)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = u;
  a.download = name;
  a.click();
  URL.revokeObjectURL(u);
}
function App() {
  const [me, setMe] = useState<Me | null>(null),
    [loading, setLoading] = useState(true),
    [state, setState] = useState<State>(emptyState()),
    [revision, setRevision] = useState(0),
    [space, setSpace] = useState<Space>("demo"),
    [view, setView] = useState<View>("Resumen"),
    [selected, setSelected] = useState(""),
    [query, setQuery] = useState(""),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false),
    [mobile, setMobile] = useState(false),
    [history, setHistory] = useState<any[]>([]),
    [attachments, setAttachments] = useState<any[]>([]),
    [notifications, setNotifications] = useState<any[]>([]),
    [users, setUsers] = useState<any[]>([]),
    [extractions, setExtractions] = useState<any[]>([]),
    [messageId, setMessageId] = useState(""),
    [modal, setModal] = useState<{ kind: string; data?: any } | null>(null);
  const loadSequence = useRef(0);
  const canWrite = me?.role !== "viewer";
  async function load() {
    const seq = ++loadSequence.current;
    const [result, h, a, n, e] = await Promise.all([
      api("/" + space + "/state"),
      api("/" + space + "/history"),
      api("/" + space + "/attachments"),
      api("/" + space + "/notifications"),
      api("/" + space + "/extractions"),
    ]);
    if (seq !== loadSequence.current) return;
    setState(result.state);
    setRevision(result.revision);
    setHistory(h);
    setAttachments(a);
    setNotifications(n);
    setExtractions(e);
  }
  async function session() {
    try {
      setMe(await api("/me"));
    } catch {
      setMe(null);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    session();
    const expired = () => setMe(null);
    window.addEventListener("auth-expired", expired);
    return () => window.removeEventListener("auth-expired", expired);
  }, []);
  useEffect(() => {
    if (me && !me.must_change) {
      setSelected("");
      setMessageId("");
      load().catch((e) => setError(e.message));
      const timer = setInterval(
        () => load().catch((e) => setError(e.message)),
        30000,
      );
      return () => {
        clearInterval(timer);
        loadSequence.current++;
      };
    }
  }, [me?.id, me?.must_change, space]);
  useEffect(() => {
    if (view === "Usuarios" && me?.role === "admin")
      api("/users")
        .then(setUsers)
        .catch((e) => setError(e.message));
  }, [view, modal]);
  const ot = state.ots.find((o) => o.id === selected) ?? state.ots[0];
  const visible = state.ots.filter((o) =>
    `${o.code} ${o.client} ${o.owner}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  const requests = state.requests.filter(
      (r) => !selected || r.otId === selected,
    ),
    messages = state.messages.filter((m) =>
      requests.some((r) => r.id === m.requestId),
    );
  const source = messages.find((m) => m.id === messageId) ?? messages.at(-1),
    sourceReq = state.requests.find((r) => r.id === source?.requestId);
  const supplier = (id: string) =>
    state.suppliers.find((p) => p.id === id)?.name ?? "Proveedor";
  const otName = (id: string) =>
    state.ots.find((o) => o.id === id)?.code ?? "OT";
  const requestLabel = (id: string) => {
    const r = state.requests.find((r) => r.id === id);
    return r ? `${otName(r.otId)} · ${supplier(r.supplierId)}` : "Solicitud";
  };
  const total = state.items.length,
    covered = state.ots.reduce((n, o) => n + coverage(state, o.id).covered, 0),
    due = state.reminders.filter(
      (r) => !r.done && r.dueAt <= new Date().toISOString(),
    ),
    waiting = state.requests.filter(
      (r) => !state.messages.some((m) => m.requestId === r.id),
    );
  async function run(task: () => Promise<void>) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await task();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function command(command: Command) {
    await api(`/${space}/commands`, {
      key: crypto.randomUUID(),
      revision,
      command,
    });
    await load();
    setNotice("Cambios guardados en el historial");
  }
  function open(kind: string, data?: any) {
    setModal({ kind, data });
    setError("");
  }
  function act(label: string, kind: string, data?: any) {
    return (
      <button disabled={!canWrite || busy} onClick={() => open(kind, data)}>
        <Plus size={16} />
        {label}
      </button>
    );
  }
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setNotice("Borrador copiado. Revísalo antes de enviarlo.");
    } catch {
      open("text", { title: "Borrador de seguimiento", text });
    }
  }
  if (loading) return <div className="center">Cargando HPI…</div>;
  if (!me) return <Login onLogin={session} />;
  if (me.must_change)
    return (
      <div className="login-page">
        <div className="login-brand">
          <img src="/hpi-logo.png" alt="HPI Manufacturing" />
          <h1>Protege tu cuenta.</h1>
          <p>Cambia tu contraseña inicial para empezar a trabajar.</p>
        </div>
        <div className="login-card">
          <PasswordForm
            onDone={() => {
              setMe(null);
              setNotice("Contraseña actualizada. Inicia sesión.");
            }}
          />
        </div>
      </div>
    );
  return (
    <div className="app">
      <aside className={mobile ? "sidebar open" : "sidebar"}>
        <a
          className="brand"
          href="#"
          onClick={(e) => {
            e.preventDefault();
            setView("Resumen");
          }}
        >
          <img src="/hpi-logo.png" alt="HPI Manufacturing" />
        </a>
        <div className="module-label">GESTIÓN COMERCIAL</div>
        <nav>
          {nav.map(([name, Icon]) => (
            <button
              key={name}
              className={view === name ? "active" : ""}
              onClick={() => {
                setView(name);
                setMobile(false);
              }}
            >
              <Icon size={19} />
              {name}
              {name === "Seguimiento" && due.length > 0 && (
                <span className="nav-count">{due.length}</span>
              )}
            </button>
          ))}
          {me.role === "admin" && (
            <button
              className={view === "Usuarios" ? "active" : ""}
              onClick={() => setView("Usuarios")}
            >
              <ShieldCheck size={19} />
              Usuarios y permisos
            </button>
          )}
        </nav>
        <div className="sidebar-bottom">
          <div className="local-dot" />
          Entorno local HPI
          <p>
            Información organizada.
            <br />
            Decisiones con evidencia.
          </p>
          <button onClick={() => open("profile")}>
            <UserRound size={18} />
            <span>
              {me.name}
              <small>
                {
                  {
                    admin: "Administrador",
                    sales: "Ventas",
                    viewer: "Consulta",
                  }[me.role]
                }
              </small>
            </span>
          </button>
          <button
            onClick={() =>
              run(async () => {
                await api("/logout", {});
                setMe(null);
              })
            }
          >
            <LogOut size={16} />
            Cerrar sesión
          </button>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <button
            className="mobile-menu icon"
            aria-label="Abrir navegación"
            onClick={() => setMobile(!mobile)}
          >
            <Menu />
          </button>
          <div className="breadcrumb">
            HPI Manufacturing <ChevronRight size={14} />{" "}
            <strong>Cotizaciones</strong>
          </div>
          <div className="top-actions">
            <select
              aria-label="Espacio de datos"
              value={space}
              onChange={(e) => {
                setSpace(e.target.value as Space);
                setError("");
                setNotice("");
              }}
            >
              <option value="demo">Demostración</option>
              <option value="work">Mi trabajo</option>
            </select>
            <button
              className="icon"
              aria-label="Ver avisos"
              onClick={() => setView("Seguimiento")}
            >
              <Bell size={20} />
              {notifications.length > 0 && <i />}
            </button>
            <button
              className="avatar"
              onClick={() => open("profile")}
              aria-label="Mi perfil"
            >
              {me.name.slice(0, 2).toUpperCase()}
            </button>
          </div>
        </header>
        <main>
          <div className="page-heading">
            <div>
              <div className="eyebrow">
                COTIZACIONES ·{" "}
                {space === "demo"
                  ? "ESPACIO DE DEMOSTRACIÓN"
                  : "ESPACIO DE TRABAJO"}
              </div>
              <h1>{view === "Resumen" ? "Cada ítem, bajo control." : view}</h1>
              <p>
                {
                  {
                    Resumen:
                      "Reúne respuestas, identifica faltantes y coordina el siguiente paso.",
                    Cotizaciones:
                      "Compara la cobertura de cada proveedor, ítem por ítem.",
                    Bandeja:
                      "Conserva la conversación y sus documentos junto a cada solicitud.",
                    Seguimiento:
                      "Prioriza pendientes y deja una próxima acción para ventas.",
                    Proveedores: "Contactos y canales en un solo lugar.",
                    Historial:
                      "Quién hizo qué, con qué información y con qué resultado.",
                    Integraciones:
                      "Una entrada común para cada canal. Evidencia antes de decisiones.",
                    Usuarios: "Cuentas individuales y permisos para el equipo.",
                  }[view]
                }
              </p>
            </div>
            <div className="actions">
              <button
                className="icon"
                title="Actualizar datos"
                aria-label="Actualizar datos"
                onClick={() => run(load)}
              >
                <RefreshCw size={18} />
              </button>
              {view === "Proveedores" ? (
                act("Nuevo proveedor", "supplier")
              ) : view === "Usuarios" ? (
                <button className="primary" onClick={() => open("user")}>
                  <Plus size={17} />
                  Crear usuario
                </button>
              ) : (
                <button
                  className="primary"
                  disabled={!canWrite}
                  onClick={() => open("ot")}
                >
                  <Plus size={17} />
                  Nueva OT
                </button>
              )}
            </div>
          </div>
          {space === "demo" && (
            <div className="demo-banner">
              <span>
                <strong>Datos de demostración.</strong> Proveedores, mensajes y
                precios ficticios. Tu información real se guarda en «Mi
                trabajo».
              </span>
              {!state.ots.length && (
                <button
                  disabled={busy || !canWrite}
                  onClick={() =>
                    run(async () => {
                      await api("/demo/seed", {});
                      await load();
                    })
                  }
                >
                  Cargar ejemplo completo <ArrowUpRight size={16} />
                </button>
              )}
            </div>
          )}
          {error && (
            <div role="alert" className="alert error">
              {error}
              <button
                className="icon"
                onClick={() => setError("")}
                aria-label="Cerrar error"
              >
                <X size={15} />
              </button>
              {error.includes("Actualiza") && (
                <button onClick={() => run(load)}>Actualizar</button>
              )}
            </div>
          )}
          {notice && (
            <div role="status" className="alert success">
              <Check size={17} />
              {notice}
              <button
                className="icon"
                aria-label="Cerrar aviso"
                onClick={() => setNotice("")}
              >
                <X size={15} />
              </button>
            </div>
          )}
          {view === "Resumen" && (
            <>
              <div className="metrics">
                <Metric
                  label="OT en seguimiento"
                  value={state.ots.length}
                  detail="Requerimientos registrados"
                  icon={<Grid2X2 />}
                />
                <Metric
                  label="Ítems cotizados"
                  value={`${covered} / ${total}`}
                  detail={
                    total
                      ? `${Math.round((covered / total) * 100)} % con oferta suficiente y revisada`
                      : "Añade los ítems de una OT"
                  }
                  icon={<Check />}
                />
                <Metric
                  label="Sin respuesta"
                  value={waiting.length}
                  detail="Solicitudes por atender"
                  icon={<Inbox />}
                />
                <Metric
                  label="Acciones vencidas"
                  value={due.length}
                  detail="Requieren seguimiento de ventas"
                  icon={<Clock3 />}
                  warning={due.length > 0}
                />
              </div>
              <div className="overview-grid">
                <section className="panel">
                  <div className="section-title">
                    <div>
                      <h2>Órdenes de trabajo</h2>
                      <p>Lo que falta, antes de decidir.</p>
                    </div>
                    <span className="count">{state.ots.length} OT</span>
                  </div>
                  <label className="search">
                    <Search size={17} />
                    <input
                      aria-label="Buscar OT o cliente"
                      placeholder="Buscar OT, cliente o responsable…"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                    />
                  </label>
                  {visible.map((o) => {
                    const c = coverage(state, o.id);
                    return (
                      <button
                        className="ot-row"
                        key={o.id}
                        onClick={() => {
                          setSelected(o.id);
                          setView("Cotizaciones");
                        }}
                      >
                        <div className="ot-code">
                          {o.code}
                          <span>{o.client}</span>
                        </div>
                        <div className="ot-progress">
                          <div>
                            <strong>
                              {c.covered} de {c.total} ítems
                            </strong>
                            <span>{c.percent}%</span>
                          </div>
                          <progress value={c.percent} max={100} />
                        </div>
                        <span
                          className={`badge ${c.percent === 100 && c.total ? "green" : "amber"}`}
                        >
                          {c.percent === 100 && c.total
                            ? "Cotización completa"
                            : "En seguimiento"}
                        </span>
                        <ChevronRight size={18} />
                      </button>
                    );
                  })}
                  {!visible.length && (
                    <Empty
                      title="Empieza con una orden de trabajo"
                      text="Registra la OT, añade sus ítems y selecciona proveedores."
                      action={act("Crear OT", "ot")}
                    />
                  )}
                  <div className="panel-footer">
                    La cobertura cuenta ítems completos. Las ofertas
                    alternativas no se suman.
                  </div>
                </section>
                <section className="panel next-actions">
                  <div className="section-title">
                    <div>
                      <span className="eyebrow gold">PRÓXIMAS ACCIONES</span>
                      <h2>Que nada se quede esperando.</h2>
                    </div>
                  </div>
                  {state.reminders
                    .filter((r) => !r.done)
                    .slice()
                    .sort((a, b) => a.dueAt.localeCompare(b.dueAt))
                    .slice(0, 4)
                    .map((r) => (
                      <div className="action-row" key={r.id}>
                        <span
                          className={`status-dot ${r.dueAt <= new Date().toISOString() ? "red" : "amber"}`}
                        />
                        <div>
                          <strong>{requestLabel(r.requestId)}</strong>
                          <p>{r.note}</p>
                          <small>
                            {r.owner} · {when(r.dueAt)}
                          </small>
                        </div>
                        <button
                          className="icon"
                          aria-label="Abrir seguimiento"
                          onClick={() => setView("Seguimiento")}
                        >
                          <ArrowUpRight size={18} />
                        </button>
                      </div>
                    ))}
                  {!state.reminders.some((r) => !r.done) && (
                    <Empty
                      title="Sin acciones pendientes"
                      text="Programa recordatorios desde una solicitud."
                    />
                  )}
                  <button
                    className="text-button"
                    onClick={() => setView("Seguimiento")}
                  >
                    Ver seguimiento <ArrowUpRight size={16} />
                  </button>
                </section>
              </div>
              <section className="panel recent">
                <div className="section-title">
                  <h2>Actividad reciente</h2>
                  <button
                    className="text-button"
                    onClick={() => setView("Historial")}
                  >
                    Ver historial <ArrowUpRight size={16} />
                  </button>
                </div>
                {history
                  .filter((h) => h.workspace !== null)
                  .slice(0, 4)
                  .map((h) => (
                    <div className="activity" key={h.id}>
                      <div className="activity-icon">
                        <History size={16} />
                      </div>
                      <div>
                        <strong>{actionName(h.action)}</strong>
                        <p>
                          {h.actor} · {when(h.created_at)}
                        </p>
                      </div>
                      <span className="badge gray">
                        {h.result.revision
                          ? `Versión ${h.result.revision}`
                          : "Registrado"}
                      </span>
                    </div>
                  ))}
                {!history.length && (
                  <p className="empty-text">
                    La actividad aparecerá aquí al registrar información.
                  </p>
                )}
              </section>
            </>
          )}
          {view === "Cotizaciones" && (
            <>
              <div className="toolbar">
                <label>
                  Orden de trabajo
                  <select
                    aria-label="Orden de trabajo"
                    value={ot?.id ?? ""}
                    onChange={(e) => setSelected(e.target.value)}
                  >
                    <option value="" disabled>
                      Selecciona una OT
                    </option>
                    {state.ots.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.code} · {o.client}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="actions">
                  {act("Añadir ítem", "item", { otId: ot?.id })}
                  {act("Solicitar a proveedor", "request", { otId: ot?.id })}
                </div>
              </div>
              {ot ? (
                <>
                  <div className="ot-summary">
                    <div>
                      <span className="eyebrow">{ot.client}</span>
                      <h2>{ot.code}</h2>
                      <p>
                        {ot.owner} · Requerido:{" "}
                        {ot.neededAt.split("-").reverse().join("/")}
                      </p>
                    </div>
                    <div className="coverage-number">
                      <strong>
                        {coverage(state, ot.id).percent}
                        <small>%</small>
                      </strong>
                      <span>
                        {coverage(state, ot.id).covered} de{" "}
                        {coverage(state, ot.id).total} ítems cotizados
                      </span>
                    </div>
                  </div>
                  <section className="panel">
                    <div className="section-title">
                      <div>
                        <h2>Matriz de cobertura</h2>
                        <p>
                          Pulsa una celda para registrar o revisar la oferta y
                          su fuente.
                        </p>
                      </div>
                      <div className="legend">
                        <span>
                          <i className="status-dot green" />
                          Cotizado
                        </span>
                        <span>
                          <i className="status-dot amber" />
                          Por revisar / parcial
                        </span>
                        <span>
                          <i className="status-dot red" />
                          Falta / vencido
                        </span>
                      </div>
                    </div>
                    <div className="table-scroll">
                      <table className="matrix">
                        <thead>
                          <tr>
                            <th>Ítem requerido</th>
                            {state.suppliers
                              .filter((p) =>
                                state.requests.some(
                                  (r) =>
                                    r.otId === ot.id && r.supplierId === p.id,
                                ),
                              )
                              .map((p) => (
                                <th key={p.id}>
                                  {p.name}
                                  <small>{p.channel}</small>
                                </th>
                              ))}
                          </tr>
                        </thead>
                        <tbody>
                          {state.items
                            .filter((i) => i.otId === ot.id)
                            .map((i) => (
                              <tr key={i.id}>
                                <th>
                                  <span className="item-code">{i.code}</span>
                                  <strong>{i.description}</strong>
                                  <small>
                                    {i.quantity} {i.unit}
                                  </small>
                                </th>
                                {state.suppliers
                                  .filter((p) =>
                                    state.requests.some(
                                      (r) =>
                                        r.otId === ot.id &&
                                        r.supplierId === p.id,
                                    ),
                                  )
                                  .map((p) => {
                                    const c = cell(state, i.id, p.id),
                                      r = state.requests.find(
                                        (r) =>
                                          r.otId === ot.id &&
                                          r.supplierId === p.id &&
                                          r.itemIds.includes(i.id),
                                      );
                                    return (
                                      <td key={p.id}>
                                        <button
                                          className={`matrix-cell ${c.tone}`}
                                          onClick={() =>
                                            r &&
                                            open("cell", {
                                              item: i,
                                              supplier: p,
                                              request: r,
                                              cell: c,
                                            })
                                          }
                                        >
                                          <span>
                                            <i
                                              className={`status-dot ${c.tone}`}
                                            />
                                            {c.label}
                                          </span>
                                          <strong>
                                            {c.offer
                                              ? money(
                                                  c.offer.unitPrice,
                                                  c.offer.currency,
                                                )
                                              : "—"}
                                          </strong>
                                          <small>
                                            {c.offer
                                              ? `${c.offer.leadDays} días · impuesto ${c.offer.tax}`
                                              : c.tone === "gray"
                                                ? "Fuera de esta solicitud"
                                                : "Registrar respuesta y oferta"}
                                          </small>
                                        </button>
                                      </td>
                                    );
                                  })}
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                    {!state.items.some((i) => i.otId === ot.id) && (
                      <Empty
                        title="Añade los ítems requeridos"
                        text="Cada ítem conserva su cantidad, unidad e identidad dentro de la OT."
                      />
                    )}
                    <div className="panel-footer">
                      Precios unitarios en su moneda original. La equivalencia
                      técnica requiere revisión humana.
                    </div>
                  </section>
                  <div className="request-cards">
                    {state.requests
                      .filter((r) => r.otId === ot.id)
                      .map((r) => (
                        <section className="panel" key={r.id}>
                          <div className="section-title">
                            <h3>{supplier(r.supplierId)}</h3>
                            <span
                              className={`badge ${state.messages.some((m) => m.requestId === r.id) ? "green" : "amber"}`}
                            >
                              {state.messages.some((m) => m.requestId === r.id)
                                ? "Respondió"
                                : "Sin respuesta"}
                            </span>
                          </div>
                          <p>
                            {r.itemIds.length} ítems solicitados · Plazo{" "}
                            {when(r.dueAt)}
                          </p>
                          <p className="muted">
                            {r.sentAt
                              ? `Envío registrado manualmente: ${when(r.sentAt)}`
                              : "Solicitud interna · envío por registrar"}
                          </p>
                          <div className="actions wrap">
                            {act("Registrar respuesta", "message", {
                              requestId: r.id,
                            })}
                            {act("Recordatorio", "reminder", {
                              requestId: r.id,
                            })}
                            <button onClick={() => copy(followup(state, r))}>
                              <Copy size={15} />
                              Borrador
                            </button>
                            {!r.sentAt && (
                              <button
                                disabled={!canWrite}
                                onClick={() =>
                                  run(() =>
                                    command({ type: "requestSent", id: r.id }),
                                  )
                                }
                              >
                                Registrar envío manual
                              </button>
                            )}
                          </div>
                        </section>
                      ))}
                  </div>
                </>
              ) : (
                <Empty
                  title="Aún no hay OT"
                  text="Crea una orden de trabajo para organizar sus cotizaciones."
                  action={act("Nueva OT", "ot")}
                />
              )}
            </>
          )}
          {view === "Bandeja" && (
            <>
              <div className="toolbar">
                <label>
                  Filtrar OT
                  <select
                    aria-label="Filtrar OT en bandeja"
                    value={selected}
                    onChange={(e) => {
                      setSelected(e.target.value);
                      setMessageId("");
                    }}
                  >
                    <option value="">Todas las OT</option>
                    {state.ots.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.code}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="actions">
                  {act("Registrar respuesta", "message")}
                </div>
              </div>
              <div className="inbox-layout">
                <section className="panel inbox-list">
                  <div className="section-title">
                    <h2>
                      Respuestas{" "}
                      <span className="count">{messages.length}</span>
                    </h2>
                  </div>
                  {messages
                    .slice()
                    .reverse()
                    .map((m) => (
                      <button
                        key={m.id}
                        className={
                          source?.id === m.id
                            ? "message-preview selected"
                            : "message-preview"
                        }
                        onClick={() => setMessageId(m.id)}
                      >
                        <div>
                          <span className="channel-label">{m.channel}</span>
                          <small>{when(m.receivedAt)}</small>
                        </div>
                        <strong>{requestLabel(m.requestId)}</strong>
                        <p>{m.text}</p>
                      </button>
                    ))}
                  {!messages.length && (
                    <Empty
                      title="Bandeja vacía"
                      text="Registra un mensaje de WhatsApp, correo, portal o llamada junto a su solicitud."
                    />
                  )}
                </section>
                <section className="panel conversation">
                  {source && sourceReq ? (
                    <>
                      <div className="section-title">
                        <div>
                          <span className="eyebrow">
                            {source.channel} · REGISTRO MANUAL
                          </span>
                          <h2>{requestLabel(source.requestId)}</h2>
                          <p>Recibido {when(source.receivedAt)}</p>
                        </div>
                        <FileText size={22} />
                      </div>
                      <div className="source-note">
                        <div className="source-avatar">
                          {supplier(sourceReq.supplierId).slice(0, 2)}
                        </div>
                        <div>
                          <strong>Contenido original registrado</strong>
                          <p>{source.text}</p>
                        </div>
                      </div>
                      <div className="attachment-area">
                        <h3>
                          <Paperclip size={17} />
                          Documentos de esta respuesta
                        </h3>
                        {attachments
                          .filter((a) => a.source_id === source.id)
                          .map((a) => (
                            <a
                              className="attachment"
                              key={a.id}
                              href={`/api/${space}/attachments/${a.id}`}
                              target="_blank"
                              rel="noreferrer"
                            >
                              <FileText size={20} />
                              <span>
                                {a.name}
                                <small>
                                  {Math.round(a.size / 1024)} KB · SHA-256{" "}
                                  {a.sha256.slice(0, 12)}…
                                </small>
                              </span>
                              <Download size={16} />
                            </a>
                          ))}
                        <label className="upload">
                          <Paperclip size={17} />
                          <span>
                            Adjuntar PDF, imagen o TXT{" "}
                            <small>
                              Hasta 10 MB. Se conserva el archivo original.
                            </small>
                          </span>
                          <input
                            aria-label="Adjuntar documento"
                            disabled={!canWrite || busy}
                            type="file"
                            accept=".pdf,.png,.jpg,.jpeg,.txt"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file)
                                run(async () => {
                                  const data = new FormData();
                                  data.append("file", file);
                                  await api(
                                    `/${space}/attachments/${source.id}`,
                                    data,
                                  );
                                  await load();
                                  setNotice(
                                    "Archivo conservado con su fuente y huella SHA-256",
                                  );
                                });
                              e.target.value = "";
                            }}
                          />
                        </label>
                      </div>
                      <div className="offer-area">
                        <div className="section-title">
                          <h3>Ofertas vinculadas</h3>
                          {act("Registrar oferta", "offer", {
                            requestId: source.requestId,
                            sourceId: source.id,
                          })}
                        </div>
                        {state.offers
                          .filter((o) => o.sourceId === source.id)
                          .map((o) => (
                            <div key={o.id} className="offer-line">
                              <span>
                                {
                                  state.items.find((i) => i.id === o.itemId)
                                    ?.description
                                }
                                <small>
                                  {o.quantity} unidades ·{" "}
                                  {o.reviewed
                                    ? "Equivalencia revisada"
                                    : "Revisión pendiente"}
                                </small>
                              </span>
                              <strong>{money(o.unitPrice, o.currency)}</strong>
                            </div>
                          ))}
                        <p className="muted">
                          Adjuntar un documento no extrae ni aprueba sus
                          precios. Registra la oferta después de revisar la
                          fuente.
                        </p>
                      </div>
                      <div className="actions">
                        {act("Revisar JSON de extracción", "extraction", {
                          sourceId: source.id,
                        })}
                        {act("Programar seguimiento", "reminder", {
                          requestId: source.requestId,
                        })}
                      </div>
                      {extractions
                        .filter((e) => e.source_id === source.id)
                        .map((e) => (
                          <details key={e.id}>
                            <summary>
                              Propuesta validada · {when(e.created_at)} ·{" "}
                              {e.actor}
                            </summary>
                            <pre>{JSON.stringify(e.payload, null, 2)}</pre>
                          </details>
                        ))}
                    </>
                  ) : (
                    <Empty
                      title="Selecciona una respuesta"
                      text="Aquí verás el mensaje, sus documentos y las ofertas vinculadas."
                    />
                  )}
                </section>
              </div>
            </>
          )}
          {view === "Seguimiento" && (
            <>
              <div className="metrics slim">
                <Metric
                  label="Vencidos"
                  value={due.length}
                  detail="Atender ahora"
                  icon={<Clock3 />}
                  warning
                />
                <Metric
                  label="Programados"
                  value={
                    state.reminders.filter((r) => !r.done && !due.includes(r))
                      .length
                  }
                  detail="Próximas acciones"
                  icon={<Bell />}
                />
                <Metric
                  label="Completados"
                  value={state.reminders.filter((r) => r.done).length}
                  detail="Conservados en historial"
                  icon={<Check />}
                />
              </div>
              <section className="panel">
                <div className="section-title">
                  <div>
                    <h2>Agenda de ventas</h2>
                    <p>
                      Los avisos internos se generan aunque cierres el
                      navegador, mientras la aplicación siga encendida.
                    </p>
                  </div>
                  {act("Nuevo recordatorio", "reminder")}
                </div>
                <div className="table-scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>Solicitud / próxima acción</th>
                        <th>Responsable</th>
                        <th>Fecha y hora · Lima</th>
                        <th>Estado</th>
                        <th>Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {state.reminders
                        .slice()
                        .sort(
                          (a, b) =>
                            Number(a.done) - Number(b.done) ||
                            a.dueAt.localeCompare(b.dueAt),
                        )
                        .map((r) => (
                          <tr key={r.id}>
                            <td>
                              <strong>{requestLabel(r.requestId)}</strong>
                              <small>{r.note}</small>
                            </td>
                            <td>{r.owner}</td>
                            <td>{when(r.dueAt)}</td>
                            <td>
                              <span
                                className={`badge ${r.done ? "green" : due.includes(r) ? "red" : "amber"}`}
                              >
                                {r.done
                                  ? "Completado"
                                  : due.includes(r)
                                    ? "Vencido"
                                    : "Programado"}
                              </span>
                            </td>
                            <td>
                              <div className="actions">
                                <button
                                  disabled={!canWrite || r.done}
                                  onClick={() =>
                                    run(() =>
                                      command({
                                        type: "reminderDone",
                                        id: r.id,
                                      }),
                                    )
                                  }
                                >
                                  <Check size={15} />
                                  Completar
                                </button>
                                <button
                                  disabled={!canWrite}
                                  onClick={() => open("reschedule", r)}
                                >
                                  Reprogramar
                                </button>
                                <button
                                  aria-label="Copiar borrador de seguimiento"
                                  onClick={() =>
                                    copy(
                                      followup(
                                        state,
                                        state.requests.find(
                                          (q) => q.id === r.requestId,
                                        )!,
                                      ),
                                    )
                                  }
                                >
                                  <Copy size={15} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
                {!state.reminders.length && (
                  <Empty
                    title="Cada pendiente necesita una próxima acción"
                    text="Asigna responsable, fecha y motivo a una solicitud."
                  />
                )}
              </section>
              <div className="info-note">
                <Bell size={18} />
                Los avisos aparecen en este panel. El envío automático por
                WhatsApp o correo se habilitará cuando se configure su canal.
              </div>
            </>
          )}
          {view === "Proveedores" && (
            <>
              <label className="search">
                <Search size={17} />
                <input
                  placeholder="Buscar proveedor o contacto…"
                  aria-label="Buscar proveedor"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>
              <div className="supplier-grid">
                {state.suppliers
                  .filter((p) =>
                    `${p.name} ${p.contact}`
                      .toLowerCase()
                      .includes(query.toLowerCase()),
                  )
                  .map((p) => {
                    const rs = state.requests.filter(
                        (r) => r.supplierId === p.id,
                      ),
                      responded = rs.filter((r) =>
                        state.messages.some((m) => m.requestId === r.id),
                      );
                    return (
                      <section className="panel supplier-card" key={p.id}>
                        <div className="supplier-top">
                          <span className="supplier-avatar">
                            {p.name.slice(0, 2).toUpperCase()}
                          </span>
                          <span className="badge gray">{p.channel}</span>
                        </div>
                        <h2>{p.name}</h2>
                        <p>{p.contact}</p>
                        <div className="supplier-stats">
                          <div>
                            <strong>{rs.length}</strong>
                            <span>Solicitudes</span>
                          </div>
                          <div>
                            <strong>{responded.length}</strong>
                            <span>Con respuesta</span>
                          </div>
                        </div>
                        <button
                          disabled={!canWrite}
                          onClick={() =>
                            open("request", { supplierId: p.id, otId: ot?.id })
                          }
                        >
                          Solicitar cotización <ArrowUpRight size={16} />
                        </button>
                      </section>
                    );
                  })}
              </div>
              {!state.suppliers.length && (
                <Empty
                  title="Registra tu primer proveedor"
                  text="Guarda su contacto y canal preferido para dar seguimiento."
                  action={act("Nuevo proveedor", "supplier")}
                />
              )}
            </>
          )}
          {view === "Historial" && (
            <section className="panel">
              <div className="section-title">
                <div>
                  <h2>Trazabilidad de la información</h2>
                  <p>
                    Usuario, entrada, resultado y versión conservados en
                    PostgreSQL.
                  </p>
                </div>
                <button
                  onClick={() =>
                    download(`HPI-${space}-historial.json`, {
                      space,
                      revision,
                      state,
                      history,
                      attachments,
                      extractions,
                    })
                  }
                >
                  <Download size={16} />
                  Exportar JSON
                </button>
              </div>
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Fecha · Lima</th>
                      <th>Usuario</th>
                      <th>Acción</th>
                      <th>Entrada y resultado</th>
                      <th>Versión</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((h) => (
                      <tr key={h.id}>
                        <td>{when(h.created_at)}</td>
                        <td>{h.actor}</td>
                        <td>{actionName(h.action)}</td>
                        <td>
                          <details>
                            <summary>Ver información</summary>
                            <pre>
                              {JSON.stringify(
                                { entrada: h.input, resultado: h.result },
                                null,
                                2,
                              )}
                            </pre>
                          </details>
                        </td>
                        <td>
                          {h.result.revision ? (
                            <button
                              onClick={() =>
                                run(async () => {
                                  const snap = await api(
                                    `/${space}/snapshots/${h.result.revision}`,
                                  );
                                  open("snapshot", snap);
                                })
                              }
                            >
                              V{h.result.revision}
                            </button>
                          ) : (
                            "—"
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="panel-footer">
                Últimos 200 eventos del espacio seleccionado y eventos de
                acceso. Las contraseñas nunca se incluyen.
              </div>
            </section>
          )}
          {view === "Integraciones" && (
            <>
              <div className="integration-hero">
                <span className="eyebrow">BASE PREPARADA PARA CRECER</span>
                <h2>Cada canal entra al mismo proceso.</h2>
                <p>
                  Respuesta → fuente original → propuesta de ítems → revisión →
                  oferta → seguimiento.
                </p>
              </div>
              <div className="supplier-grid">
                {[
                  [
                    "WhatsApp",
                    "Registra mensajes y archivos manualmente. La conexión automática necesita cuenta empresarial, webhooks y permisos.",
                  ],
                  [
                    "Correo y portales",
                    "Conserva respuestas de distintos proveedores. Conectores por buzón o portal requieren acceso autorizado.",
                  ],
                  [
                    "Documentos y LLM",
                    "Adjunta PDF e imágenes. El contrato JSON valida campos, ítems y citas antes de una revisión humana.",
                  ],
                  [
                    "Informes y ERP",
                    "Módulo independiente. El vínculo futuro conservará la OT y la revisión de origen, sin escritura directa en informes.",
                  ],
                ].map(([title, text]) => (
                  <section className="panel integration-card" key={title}>
                    <Plug size={24} />
                    <span className="badge amber">Conexión pendiente</span>
                    <h2>{title}</h2>
                    <p>{text}</p>
                  </section>
                ))}
              </div>
              <div className="info-note">
                <ShieldCheck size={20} />
                La base funciona sin enviar tus documentos a un modelo externo.
                Las propuestas de extracción se revisan desde la bandeja.
              </div>
            </>
          )}
          {view === "Usuarios" && me.role === "admin" && (
            <section className="panel">
              <div className="section-title">
                <h2>Equipo y acceso</h2>
                <span className="badge green">Sesiones de 8 horas</span>
              </div>
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Nombre</th>
                      <th>Usuario</th>
                      <th>Permiso</th>
                      <th>Cuenta</th>
                      <th>Acción</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td>
                          <strong>{u.name}</strong>
                        </td>
                        <td>{u.username}</td>
                        <td>
                          {
                            (
                              {
                                admin: "Administrador",
                                sales: "Ventas",
                                viewer: "Sólo lectura",
                              } as any
                            )[u.role]
                          }
                        </td>
                        <td>
                          <span
                            className={`badge ${u.active ? "green" : "gray"}`}
                          >
                            {u.active ? "Activa" : "Desactivada"}
                          </span>
                          {u.must_change && (
                            <small>Cambio de clave pendiente</small>
                          )}
                        </td>
                        <td>
                          {u.id !== me.id ? (
                            <button onClick={() => open("editUser", u)}>
                              Gestionar acceso
                            </button>
                          ) : (
                            <button onClick={() => open("profile")}>
                              Mi perfil
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="panel-footer">
                Ventas registra y consulta información. Sólo lectura consulta.
                El administrador gestiona cuentas y permisos.
              </div>
            </section>
          )}
          <footer>
            HPI Manufacturing{" "}
            <span>
              Gestión de cotizaciones ·{" "}
              {space === "demo" ? "Demostración" : "Trabajo"} · Actualización
              cada 30 s
            </span>
          </footer>
        </main>
      </div>
      {modal && (
        <Modal title={modalTitle(modal.kind)} onClose={() => setModal(null)}>
          <ModalContent
            key={modal.kind}
            modal={modal}
            state={state}
            me={me}
            canWrite={canWrite}
            busy={busy}
            space={space}
            run={run}
            command={command}
            close={() => setModal(null)}
            open={open}
            load={load}
            session={session}
            setView={setView}
            setSelected={setSelected}
            setMessageId={setMessageId}
            setMe={setMe}
          />
          {error && (
            <div className="alert error" role="alert">
              {error}
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
function actionName(s: string) {
  return (
    (
      {
        ot: "OT creada",
        supplier: "Proveedor registrado",
        item: "Ítem añadido",
        request: "Solicitud creada",
        message: "Respuesta registrada",
        offer: "Oferta registrada",
        reminder: "Recordatorio programado",
        reminderDone: "Acción completada",
        reminderReschedule: "Recordatorio reprogramado",
        requestSent: "Envío registrado manualmente",
        attachmentAdded: "Documento adjuntado",
        extractionValidated: "Propuesta de extracción validada",
        demoSeed: "Demostración cargada",
        reminderDue: "Aviso de seguimiento generado",
        login: "Inicio de sesión",
        loginFailed: "Intento de acceso rechazado",
        passwordChanged: "Contraseña actualizada",
        userCreated: "Usuario creado",
        userUpdated: "Permisos de usuario actualizados",
      } as Record<string, string>
    )[s] ?? s
  );
}
function Metric({ label, value, detail, icon, warning = false }: any) {
  return (
    <div className={`metric ${warning ? "warning" : ""}`}>
      <div>
        <span>{label}</span>
        {icon}
      </div>
      <strong>{value}</strong>
      <p>{detail}</p>
    </div>
  );
}
function Empty({ title, text, action }: any) {
  return (
    <div className="empty">
      <Grid2X2 size={28} />
      <h3>{title}</h3>
      <p>{text}</p>
      {action}
    </div>
  );
}
function Modal({ title, onClose, children }: any) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="hpi-modal-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div className="modal-heading">
        <h2 id="hpi-modal-title">{title}</h2>
        <button className="icon" onClick={onClose} aria-label="Cerrar ventana">
          <X size={20} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
function modalTitle(kind: string) {
  return (
    (
      {
        ot: "Nueva orden de trabajo",
        item: "Añadir ítem requerido",
        supplier: "Nuevo proveedor",
        request: "Solicitud de cotización",
        message: "Registrar respuesta",
        offer: "Registrar oferta por ítem",
        reminder: "Programar recordatorio",
        reschedule: "Reprogramar recordatorio",
        user: "Crear usuario",
        editUser: "Gestionar acceso",
        profile: "Mi cuenta",
        cell: "Detalle de cotización",
        extraction: "Revisar propuesta de extracción",
        snapshot: "Versión conservada",
        text: "Borrador de seguimiento",
      } as any
    )[kind] ?? "Información"
  );
}
type Field = {
  name: string;
  label: string;
  type?: string;
  options?: { value: string; label: string }[];
  value?: any;
  required?: boolean;
  min?: number;
  max?: number;
  hint?: string;
};
function Form({
  fields,
  submit,
  busy,
  label = "Guardar",
  initial = {},
}: {
  fields: Field[];
  submit: (v: any) => void;
  busy: boolean;
  label?: string;
  initial?: any;
}) {
  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        submit(
          Object.fromEntries(
            fields.map((f) => {
              const el = form.elements.namedItem(
                "f-" + f.name,
              ) as HTMLInputElement;
              return [f.name, f.type === "checkbox" ? el.checked : el.value];
            }),
          ),
        );
      }}
    >
      {fields.map((f) => (
        <label key={f.name} htmlFor={"f-" + f.name}>
          {f.label}
          {f.type === "select" ? (
            <select
              id={"f-" + f.name}
              required={f.required !== false}
              defaultValue={initial[f.name] ?? f.value ?? ""}
            >
              <option value="">Seleccionar…</option>
              {f.options?.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          ) : f.type === "textarea" ? (
            <textarea
              id={"f-" + f.name}
              rows={5}
              required={f.required !== false}
              defaultValue={initial[f.name] ?? f.value ?? ""}
            />
          ) : f.type === "checkbox" ? (
            <span className="checkline">
              <input
                id={"f-" + f.name}
                type="checkbox"
                defaultChecked={initial[f.name] ?? f.value ?? false}
              />
              <span>{f.hint}</span>
            </span>
          ) : (
            <input
              id={"f-" + f.name}
              type={f.type ?? "text"}
              min={f.min}
              max={f.max}
              step={f.type === "number" ? "any" : undefined}
              required={f.required !== false}
              autoComplete={f.type === "password" ? "new-password" : undefined}
              defaultValue={initial[f.name] ?? f.value ?? ""}
            />
          )}{" "}
          {f.type !== "checkbox" && f.hint && <small>{f.hint}</small>}
        </label>
      ))}
      <button type="submit" className="primary" disabled={busy}>
        {busy ? "Guardando…" : label}
        <Check size={16} />
      </button>
    </form>
  );
}
function Login({ onLogin }: any) {
  const [busy, setBusy] = useState(false),
    [err, setErr] = useState("");
  return (
    <div className="login-page">
      <div className="login-brand">
        <img src="/hpi-logo.png" alt="HPI Manufacturing" />
        <span className="eyebrow">GESTIÓN COMERCIAL</span>
        <h1>
          De cada respuesta,
          <br />
          al siguiente paso.
        </h1>
        <p>
          Controla cotizaciones, proveedores y pendientes desde una sola vista.
        </p>
        <div className="login-points">
          <span>
            <Check />
            Seguimiento por OT e ítem
          </span>
          <span>
            <Check />
            Evidencia e historial
          </span>
          <span>
            <Check />
            Tu equipo, coordinado
          </span>
        </div>
      </div>
      <div className="login-card">
        <ShieldCheck size={30} />
        <h2>Ingresa a tu espacio</h2>
        <p>Usa tu cuenta de HPI Manufacturing.</p>
        <Form
          fields={[
            { name: "username", label: "Usuario" },
            { name: "password", label: "Contraseña", type: "password" },
          ]}
          label="Iniciar sesión"
          busy={busy}
          submit={async (v) => {
            setBusy(true);
            setErr("");
            try {
              await api("/login", v);
              await onLogin();
            } catch (e: any) {
              setErr(e.message);
            } finally {
              setBusy(false);
            }
          }}
        />
        {err && (
          <p role="alert" className="error-text">
            {err}
          </p>
        )}
        <small>
          Acceso local. Si no tienes cuenta, solicítala al administrador.
        </small>
      </div>
    </div>
  );
}
function PasswordForm({ onDone }: any) {
  const [busy, setBusy] = useState(false),
    [err, setErr] = useState("");
  return (
    <>
      <h2>Actualizar contraseña</h2>
      <p>Usa al menos 12 caracteres. El cambio cierra las sesiones abiertas.</p>
      <Form
        fields={[
          { name: "current", label: "Contraseña actual", type: "password" },
          { name: "password", label: "Nueva contraseña", type: "password" },
          {
            name: "confirm",
            label: "Repetir nueva contraseña",
            type: "password",
          },
        ]}
        busy={busy}
        label="Cambiar contraseña"
        submit={async (v) => {
          setBusy(true);
          setErr("");
          try {
            if (v.password !== v.confirm)
              throw new Error("Las contraseñas no coinciden");
            await api("/password", {
              current: v.current,
              password: v.password,
            });
            onDone();
          } catch (e: any) {
            setErr(e.message);
          } finally {
            setBusy(false);
          }
        }}
      />
      {err && (
        <p role="alert" className="error-text">
          {err}
        </p>
      )}
    </>
  );
}
function ModalContent(p: any) {
  const {
      modal,
      state: s,
      me,
      canWrite,
      busy,
      space,
      run,
      command,
      close,
      open,
      setView,
      setSelected,
      setMessageId,
      setMe,
    } = p,
    { kind, data = {} } = modal;
  const [requestId, setRequestId] = useState(
      data.requestId ?? s.requests[0]?.id ?? "",
    ),
    [sourceId, setSourceId] = useState(data.sourceId ?? ""),
    [otId, setOtId] = useState(data.otId ?? s.ots[0]?.id ?? ""),
    [itemIds, setItemIds] = useState<string[]>([]),
    [json, setJson] = useState(
      JSON.stringify({ sourceId: data.sourceId, lines: [] }, null, 2),
    );
  const r = s.requests.find((x: any) => x.id === requestId);
  const requestOptions = s.requests.map((r: any) => ({
    value: r.id,
    label: `${s.ots.find((o: any) => o.id === r.otId)?.code} · ${s.suppliers.find((p: any) => p.id === r.supplierId)?.name}`,
  }));
  const selectRequest = (
    <label className="field">
      Solicitud
      <select
        aria-label="Solicitud"
        value={requestId}
        onChange={(e) => {
          setRequestId(e.target.value);
          setSourceId("");
        }}
      >
        <option value="">Seleccionar…</option>
        {requestOptions.map((o: any) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
  const doCommand = (c: any) =>
    run(async () => {
      await command(c);
      close();
    });
  const channels = [
    { value: "whatsapp", label: "WhatsApp" },
    { value: "email", label: "Correo" },
    { value: "telefono", label: "Teléfono" },
    { value: "portal", label: "Portal" },
    { value: "manual", label: "Manual" },
  ];
  if (kind === "profile")
    return (
      <>
        <div className="profile-summary">
          <UserRound />
          <h3>{me.name}</h3>
          <p>
            {me.username} · {me.role}
          </p>
        </div>
        <PasswordForm
          onDone={() => {
            setMe(null);
            close();
          }}
        />
      </>
    );
  if (kind === "text")
    return (
      <>
        <p className="muted">
          Borrador. Revisa el contenido antes de enviarlo por tu canal habitual.
        </p>
        <textarea rows={9} readOnly value={data.text} />
      </>
    );
  if (kind === "snapshot")
    return (
      <>
        <p>
          Versión {data.revision} · {when(data.created_at)}
        </p>
        <p className="hash">SHA-256 {data.hash}</p>
        <p>Consulta histórica de sólo lectura.</p>
        <pre>{JSON.stringify(data.payload, null, 2)}</pre>
        <button
          onClick={() => download(`HPI-version-${data.revision}.json`, data)}
        >
          <Download size={16} />
          Descargar versión
        </button>
      </>
    );
  if (kind === "cell") {
    const c = data.cell,
      offers = s.offers.filter(
        (o: any) =>
          o.requestId === data.request.id && o.itemId === data.item.id,
      );
    return (
      <>
        <div className="detail-heading">
          <h3>{data.item.description}</h3>
          <p>
            {data.supplier.name} · {data.item.quantity} {data.item.unit}{" "}
            requeridos
          </p>
          <span className={`badge ${c.tone}`}>{c.label}</span>
        </div>
        {offers
          .slice()
          .reverse()
          .map((o: any, i: number) => (
            <div className="offer-detail" key={o.id}>
              <strong>
                {money(o.unitPrice, o.currency)} / {data.item.unit}{" "}
                {i === 0 && <span className="badge gray">Última versión</span>}
              </strong>
              <p>
                Cantidad: {o.quantity} · Entrega: {o.leadDays} días
              </p>
              <p>
                Vigente hasta {o.validUntil} · Impuestos: {o.tax}
              </p>
              <p>
                {o.reviewed
                  ? "Equivalencia técnica revisada"
                  : "Equivalencia técnica pendiente"}
              </p>
              <blockquote>
                {s.messages.find((m: any) => m.id === o.sourceId)?.text}
              </blockquote>
              <button
                onClick={() => {
                  setView("Bandeja");
                  setSelected(data.request.otId);
                  setMessageId(o.sourceId);
                  close();
                }}
              >
                Ver fuente y documentos <ArrowUpRight size={15} />
              </button>
            </div>
          ))}
        <div className="actions wrap">
          <button
            disabled={!canWrite}
            onClick={() => open("message", { requestId: data.request.id })}
          >
            Registrar respuesta
          </button>
          <button
            className="primary"
            disabled={
              !canWrite ||
              !s.messages.some((m: any) => m.requestId === data.request.id)
            }
            onClick={() =>
              open("offer", {
                requestId: data.request.id,
                itemId: data.item.id,
              })
            }
          >
            Registrar oferta
          </button>
        </div>
      </>
    );
  }
  if (kind === "ot")
    return (
      <Form
        fields={[
          { name: "code", label: "Código de OT" },
          { name: "client", label: "Cliente" },
          { name: "owner", label: "Responsable de ventas" },
          { name: "neededAt", label: "Fecha requerida", type: "date" },
        ]}
        initial={{ neededAt: day(7), owner: me.name }}
        busy={busy}
        submit={(v) => doCommand({ type: "ot", ...v })}
      />
    );
  if (kind === "supplier")
    return (
      <Form
        fields={[
          { name: "name", label: "Nombre del proveedor" },
          { name: "contact", label: "Contacto / teléfono / correo" },
          {
            name: "channel",
            label: "Canal preferido",
            type: "select",
            options: channels,
          },
        ]}
        busy={busy}
        submit={(v) => doCommand({ type: "supplier", ...v })}
      />
    );
  if (kind === "item")
    return (
      <Form
        fields={[
          {
            name: "otId",
            label: "Orden de trabajo",
            type: "select",
            options: s.ots.map((o: any) => ({ value: o.id, label: o.code })),
          },
          { name: "code", label: "Código o referencia" },
          { name: "description", label: "Descripción requerida" },
          {
            name: "quantity",
            label: "Cantidad requerida",
            type: "number",
            min: 0.001,
          },
          { name: "unit", label: "Unidad" },
        ]}
        initial={{ otId: data.otId, unit: "und" }}
        busy={busy}
        submit={(v) =>
          doCommand({ type: "item", ...v, quantity: Number(v.quantity) })
        }
      />
    );
  if (kind === "request")
    return (
      <>
        <label className="field">
          Orden de trabajo
          <select
            aria-label="OT de solicitud"
            value={otId}
            onChange={(e) => {
              setOtId(e.target.value);
              setItemIds([]);
            }}
          >
            <option value="">Seleccionar…</option>
            {s.ots.map((o: any) => (
              <option key={o.id} value={o.id}>
                {o.code}
              </option>
            ))}
          </select>
        </label>
        <fieldset>
          <legend>Ítems a solicitar</legend>
          {s.items
            .filter((i: any) => i.otId === otId)
            .map((i: any) => (
              <label className="checkline" key={i.id}>
                <input
                  type="checkbox"
                  checked={itemIds.includes(i.id)}
                  onChange={(e) =>
                    setItemIds(
                      e.target.checked
                        ? [...itemIds, i.id]
                        : itemIds.filter((id) => id !== i.id),
                    )
                  }
                />
                {i.code} · {i.description} · {i.quantity} {i.unit}
              </label>
            ))}
        </fieldset>
        <Form
          fields={[
            {
              name: "supplierId",
              label: "Proveedor",
              type: "select",
              options: s.suppliers.map((x: any) => ({
                value: x.id,
                label: x.name,
              })),
            },
            {
              name: "dueAt",
              label: "Plazo para responder · hora local",
              type: "datetime-local",
            },
          ]}
          initial={{ supplierId: data.supplierId }}
          busy={busy}
          label="Crear solicitud interna"
          submit={(v) =>
            doCommand({
              type: "request",
              otId,
              supplierId: v.supplierId,
              itemIds,
              dueAt: new Date(v.dueAt).toISOString(),
            })
          }
        />
        <p className="muted">
          Este registro organiza el seguimiento. El envío se realiza por el
          canal habitual y se registra por separado.
        </p>
      </>
    );
  if (kind === "message")
    return (
      <>
        {selectRequest}
        <Form
          fields={[
            {
              name: "channel",
              label: "Canal de origen",
              type: "select",
              options: channels,
            },
            {
              name: "text",
              label: "Mensaje o transcripción literal",
              type: "textarea",
            },
            {
              name: "receivedAt",
              label: "Fecha y hora recibida · hora local",
              type: "datetime-local",
            },
          ]}
          initial={{
            channel:
              s.suppliers.find((x: any) => x.id === r?.supplierId)?.channel ??
              "manual",
          }}
          busy={busy}
          label="Guardar respuesta"
          submit={(v) =>
            doCommand({
              type: "message",
              ...v,
              requestId,
              receivedAt: new Date(v.receivedAt).toISOString(),
            })
          }
        />
        <p className="muted">
          Después de guardar puedes adjuntar PDF, imagen o TXT desde la bandeja.
        </p>
      </>
    );
  if (kind === "offer")
    return (
      <>
        {selectRequest}
        <label className="field">
          Respuesta que respalda la oferta
          <select
            aria-label="Fuente de la oferta"
            value={sourceId}
            onChange={(e) => setSourceId(e.target.value)}
          >
            <option value="">Seleccionar fuente…</option>
            {s.messages
              .filter((m: any) => m.requestId === requestId)
              .map((m: any) => (
                <option key={m.id} value={m.id}>
                  {m.text.slice(0, 80)}
                </option>
              ))}
          </select>
        </label>
        <Form
          key={requestId}
          fields={[
            {
              name: "itemId",
              label: "Ítem solicitado",
              type: "select",
              options: s.items
                .filter((i: any) => r?.itemIds.includes(i.id))
                .map((i: any) => ({
                  value: i.id,
                  label: `${i.code} · ${i.description} (${i.quantity} ${i.unit})`,
                })),
            },
            {
              name: "quantity",
              label: "Cantidad ofrecida",
              type: "number",
              min: 0.001,
            },
            {
              name: "unitPrice",
              label: "Precio unitario",
              type: "number",
              min: 0,
            },
            {
              name: "currency",
              label: "Moneda",
              type: "select",
              options: ["PEN", "USD", "EUR"].map((value) => ({
                value,
                label: value,
              })),
            },
            {
              name: "tax",
              label: "Impuestos",
              type: "select",
              options: [
                { value: "incluido", label: "Incluidos" },
                { value: "excluido", label: "No incluidos" },
                { value: "no_indicado", label: "No indicados" },
              ],
            },
            {
              name: "leadDays",
              label: "Plazo de entrega · días",
              type: "number",
              min: 0,
            },
            { name: "validUntil", label: "Vigente hasta", type: "date" },
            {
              name: "reviewed",
              label: "Revisión técnica",
              type: "checkbox",
              hint: "Revisé la equivalencia del ítem con la necesidad de esta OT.",
            },
          ]}
          initial={{
            itemId: data.itemId,
            currency: "PEN",
            tax: "no_indicado",
            reviewed: false,
          }}
          busy={busy}
          submit={(v) =>
            doCommand({
              type: "offer",
              ...v,
              requestId,
              sourceId,
              quantity: Number(v.quantity),
              unitPrice: Number(v.unitPrice),
              leadDays: Number(v.leadDays),
              reviewed: v.reviewed === true,
            })
          }
        />
        <p className="muted">
          Se crea una nueva versión. Las anteriores permanecen en el historial.
        </p>
      </>
    );
  if (kind === "reminder")
    return (
      <>
        {selectRequest}
        <Form
          fields={[
            { name: "owner", label: "Responsable" },
            {
              name: "dueAt",
              label: "Fecha y hora de aviso · hora local",
              type: "datetime-local",
            },
            { name: "note", label: "Próxima acción", type: "textarea" },
          ]}
          initial={{ owner: me.name }}
          busy={busy}
          submit={(v) =>
            doCommand({
              type: "reminder",
              ...v,
              requestId,
              dueAt: new Date(v.dueAt).toISOString(),
            })
          }
        />
      </>
    );
  if (kind === "reschedule")
    return (
      <Form
        fields={[
          {
            name: "dueAt",
            label: "Nueva fecha y hora · hora local",
            type: "datetime-local",
          },
        ]}
        busy={busy}
        submit={(v) =>
          doCommand({
            type: "reminderReschedule",
            id: data.id,
            dueAt: new Date(v.dueAt).toISOString(),
          })
        }
      />
    );
  if (kind === "user" || kind === "editUser")
    return (
      <>
        <Form
          fields={[
            ...(kind === "user"
              ? [
                  {
                    name: "username",
                    label: "Usuario · minúsculas, números, punto o guion",
                  },
                  { name: "name", label: "Nombre de la persona" },
                ]
              : []),
            {
              name: "role",
              label: "Permiso",
              type: "select",
              options: [
                { value: "sales", label: "Ventas · registrar y consultar" },
                { value: "viewer", label: "Sólo lectura" },
                { value: "admin", label: "Administrador" },
              ],
            },
            ...(kind === "editUser"
              ? [
                  {
                    name: "active",
                    label: "Cuenta habilitada",
                    type: "checkbox",
                    hint: "Permitir el acceso a esta persona",
                  },
                ]
              : []),
            {
              name: "password",
              label:
                kind === "user"
                  ? "Contraseña inicial · mínimo 12 caracteres"
                  : "Restablecer clave · opcional, mínimo 12 caracteres",
              type: "password",
              required: kind === "user",
            },
          ]}
          initial={
            kind === "editUser"
              ? { role: data.role, active: data.active }
              : { role: "sales" }
          }
          busy={busy}
          submit={(v) =>
            run(async () => {
              if (kind === "user") await api("/users", v);
              else
                await api(
                  `/users/${data.id}`,
                  {
                    role: v.role,
                    active: !!v.active,
                    ...(v.password ? { password: v.password } : {}),
                  },
                  "PATCH",
                );
              close();
            })
          }
        />
        <p className="muted">
          La contraseña inicial debe cambiarse al entrar. Los cambios de acceso
          cierran las sesiones de esa cuenta.
        </p>
      </>
    );
  if (kind === "extraction")
    return (
      <>
        <p>
          Propuesta JSON con ítems de esta solicitud y citas literales de la
          respuesta. La validación no registra una oferta ni aprueba
          equivalencias.
        </p>
        <textarea
          aria-label="JSON de extracción"
          rows={14}
          value={json}
          onChange={(e) => setJson(e.target.value)}
        />
        <div className="actions">
          <button
            className="primary"
            disabled={!canWrite || busy}
            onClick={() =>
              run(async () => {
                await api(`/${space}/extractions`, JSON.parse(json));
                await p.load();
                close();
              })
            }
          >
            Validar y conservar propuesta
          </button>
        </div>
        <details>
          <summary>Ver ítems e identidad de la fuente</summary>
          <pre>
            {JSON.stringify(
              {
                sourceId: data.sourceId,
                items: s.items.filter((i: any) =>
                  s.requests
                    .find(
                      (r: any) =>
                        r.id ===
                        s.messages.find((m: any) => m.id === data.sourceId)
                          ?.requestId,
                    )
                    ?.itemIds.includes(i.id),
                ),
                lineExample: {
                  itemId: "ID del ítem",
                  quantity: null,
                  unitPrice: null,
                  currency: null,
                  quote: "Cita literal de la respuesta",
                  confidence: 0,
                },
              },
              null,
              2,
            )}
          </pre>
        </details>
      </>
    );
  return null;
}
createRoot(document.getElementById("root")!).render(<App />);
