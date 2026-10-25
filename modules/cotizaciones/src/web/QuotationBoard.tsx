import React, { useState } from "react";
import {
  Search,
  Plus,
  Grid2X2,
  List,
  MessageSquare,
  Clock3,
  Copy,
  ArrowUpRight,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Filter,
  X,
  Download,
  SlidersHorizontal,
  ArrowDownWideNarrow,
} from "lucide-react";
import { sortItems, matrixCsv, offerConditions } from "../shared/operations";
import { AttentionCenter } from "./AttentionCenter";
import { requestActivity } from "../shared/visibility";
import {
  cell,
  coverage,
  followup,
  type State,
  type Command,
} from "../shared/domain";
import {
  itemSummary,
  requestSummary,
  filterItems,
  channelLabel,
  deadlineLabel,
  type Tone,
} from "../shared/presentation";
type Props = {
  state: State;
  selected: string;
  select: (id: string) => void;
  open: (kind: string, data?: unknown) => void;
  canWrite: boolean;
  busy: boolean;
  copy: (text: string) => void;
  command: (c: Command) => Promise<void>;
  run: (fn: () => Promise<void>) => void;
  onSource: (requestId: string) => void;
};
const money = (n: number, c: string) =>
  new Intl.NumberFormat("es-PE", { style: "currency", currency: c }).format(n);
const localDateTime = (value: string) =>
  new Intl.DateTimeFormat("es-PE", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Lima",
  }).format(new Date(value));
const icons = {
  green: CheckCircle2,
  amber: AlertTriangle,
  red: AlertCircle,
  gray: AlertCircle,
  info: MessageSquare,
};
export function Status({ tone, label }: { tone: Tone; label: string }) {
  const Icon = icons[tone];
  return (
    <span className={`badge ${tone}`}>
      <Icon size={13} aria-hidden="true" />
      {label}
    </span>
  );
}
export function QuotationBoard({
  state: s,
  selected,
  select,
  open,
  canWrite,
  busy,
  copy,
  command,
  run,
  onSource,
}: Props) {
  const [query, setQuery] = useState(""),
    [filter, setFilter] = useState("all"),
    [supplierId, setSupplierId] = useState(""),
    [order, setOrder] = useState("priority"),
    [dense, setDense] = useState(false),
    [page, setPage] = useState({ key: "", number: 0 }),
    [layout, setLayout] = useState<"matrix" | "cards">(() =>
      innerWidth < 900 ? "cards" : "matrix",
    );
  const ot = s.ots.find((o) => o.id === selected) ?? s.ots[0];
  if (!ot)
    return (
      <section className="panel empty">
        <Grid2X2 />
        <h2>Organiza tu primera cotización</h2>
        <p>
          Crea una OT, añade los ítems y selecciona los proveedores que
          consultarás.
        </p>
        <button
          disabled={!canWrite}
          onClick={() => open("ot")}
          className="primary"
        >
          <Plus size={16} />
          Nueva OT
        </button>
      </section>
    );
  const requests = s.requests.filter((r) => r.otId === ot.id),
    providers = s.suppliers.filter((p) =>
      requests.some((r) => r.supplierId === p.id),
    ),
    shownProviders = providers.filter(
      (p) => !supplierId || p.id === supplierId,
    ),
    all = s.items.filter((i) => i.otId === ot.id),
    items = sortItems(
      s,
      filterItems(s, ot.id, query, filter, supplierId),
      order,
      undefined,
      supplierId,
    ),
    c = coverage(s, ot.id),
    stats = {
      covered: all.filter(
        (i) => itemSummary(s, i.id, undefined, supplierId).tone === "green",
      ).length,
      review: all.filter(
        (i) => itemSummary(s, i.id, undefined, supplierId).tone === "amber",
      ).length,
      missing: all.filter((i) =>
        ["red", "gray"].includes(
          itemSummary(s, i.id, undefined, supplierId).tone,
        ),
      ).length,
    };
  const pageKey = JSON.stringify([ot.id, query, filter, supplierId, order]),
    pageNumber =
      page.key === pageKey
        ? Math.min(page.number, Math.max(0, Math.ceil(items.length / 50) - 1))
        : 0,
    pageItems = items.slice(pageNumber * 50, pageNumber * 50 + 50);
  const openCell = (
    i: State["items"][number],
    p: State["suppliers"][number],
  ) => {
    const request = requests.find(
      (r) => r.supplierId === p.id && r.itemIds.includes(i.id),
    );
    if (request)
      open("cell", {
        item: i,
        supplier: p,
        request,
        cell: cell(s, i.id, p.id),
      });
  };
  function CellButton({
    i,
    p,
  }: {
    i: State["items"][number];
    p: State["suppliers"][number];
  }) {
    const c = cell(s, i.id, p.id),
      deficit = c.offer
        ? Math.max(0, i.quantity - c.offer.quantity)
        : i.quantity,
      partial = c.tone === "amber" && deficit > 0,
      label = partial ? "Cantidad parcial" : c.label,
      conditions = offerConditions(s, i.id, p.id),
      Icon = icons[c.tone];
    return (
      <button
        className={`quote-cell ${c.tone}`}
        disabled={c.tone === "gray"}
        onClick={() => openCell(i, p)}
        aria-label={`${i.code} · ${p.name} · ${label}`}
      >
        <span className="cell-state">
          <Icon size={14} />
          {label}
        </span>
        {c.offer ? (
          <>
            <strong>
              {money(c.offer.unitPrice, c.offer.currency)}
              <small> / {i.unit}</small>
            </strong>
            <span className="cell-quantity">
              {c.offer.quantity} de {i.quantity} {i.unit}
            </span>
            <span className="cell-foot">
              {c.offer.leadDays} días ·{" "}
              {c.offer.tax === "incluido"
                ? "Impuestos incluidos"
                : c.offer.tax === "excluido"
                  ? "Más impuestos"
                  : "Impuestos por precisar"}
            </span>
            {conditions.length > 0 && (
              <span className="cell-conditions">{conditions.join(" · ")}</span>
            )}
            <span className="cell-validity">
              Vigencia: {c.offer.validUntil.split("-").reverse().join("/")}
            </span>
          </>
        ) : (
          <>
            <strong className="no-price">
              {c.tone === "gray" ? "No solicitado" : "Por cotizar"}
            </strong>
            <span className="cell-foot">
              {c.tone === "gray"
                ? "No forma parte de esta solicitud"
                : "Abrir detalle y registrar respuesta"}
            </span>
          </>
        )}
      </button>
    );
  }
  return (
    <div
      className={`quote-board ${dense ? "density-compact" : "density-comfortable"}`}
    >
      <div className="toolbar">
        <label>
          Orden de trabajo
          <select
            aria-label="Orden de trabajo"
            value={ot.id}
            onChange={(e) => {
              select(e.target.value);
              setSupplierId("");
              setFilter("all");
              setQuery("");
            }}
          >
            {s.ots.map((o) => (
              <option key={o.id} value={o.id}>
                {o.code} · {o.client}
              </option>
            ))}
          </select>
        </label>
        <div className="actions wrap">
          <button
            disabled={!canWrite}
            onClick={() => open("item", { otId: ot.id })}
          >
            <Plus size={16} />
            Añadir ítem
          </button>
          <button
            disabled={!canWrite}
            className="primary"
            onClick={() => open("request", { otId: ot.id })}
          >
            <Plus size={16} />
            Solicitar a proveedor
          </button>
        </div>
      </div>
      <section className="ot-hero">
        <div>
          <span className="eyebrow">ORDEN DE TRABAJO</span>
          <h2>{ot.code}</h2>
          <strong>{ot.client}</strong>
          <p>
            Responsable: {ot.owner} <span>·</span> Requerido:{" "}
            {ot.neededAt.split("-").reverse().join("/")}
          </p>
        </div>
        <div className="coverage-widget">
          <span>
            <strong>{c.percent}%</strong>
            <small>de cobertura de la OT</small>
          </span>
          <div
            className="coverage-track"
            role="progressbar"
            aria-valuenow={c.percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Cobertura de la OT"
          >
            {all.map((i) => (
              <i
                className={itemSummary(s, i.id).tone}
                key={i.id}
                title={`${i.code}: ${itemSummary(s, i.id).label}`}
              />
            ))}
          </div>
          <p>
            {c.covered} de {c.total} ítems con oferta suficiente y revisada
          </p>
        </div>
      </section>
      {requests.length > 0 && (
        <section className="supplier-pulse" aria-label="Accesos por proveedor">
          <div className="supplier-pulse-title">
            <strong>¿Con qué proveedor seguimos?</strong>
            <span>Filtra sus ítems y revisa su avance.</span>
          </div>
          <div className="supplier-pulse-grid">
            <button
              className="supplier-pulse-all"
              aria-pressed={!supplierId}
              onClick={() => {
                setSupplierId("");
                setFilter("all");
                setQuery("");
              }}
            >
              Todos los proveedores<strong>{providers.length}</strong>
            </button>
            {requests.map((r) => {
              const p = providers.find((p) => p.id === r.supplierId)!,
                summary = requestSummary(s, r.id);
              return (
                <button
                  key={r.id}
                  className={`supplier-pulse-card ${summary.tone}`}
                  aria-pressed={supplierId === p.id}
                  aria-label={`Ver ítems de ${p.name}`}
                  onClick={() => {
                    setSupplierId(p.id);
                    setFilter("all");
                    setQuery("");
                  }}
                >
                  <strong>{p.name}</strong>
                  <Status tone={summary.tone} label={summary.label} />
                  <span>
                    {summary.covered} de {summary.total} ítems cotizados ·{" "}
                    {channelLabel(p.channel)}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}
      <AttentionCenter
        state={s}
        otId={ot.id}
        canWrite={canWrite && !busy}
        onAction={(task) => {
          if (task.kind === "reminder")
            open(
              "reschedule",
              s.reminders.find((r) => r.id === task.reminderId),
            );
          else if (task.kind === "no-response")
            open("message", { requestId: task.requestId });
          else if (task.kind === "unscheduled")
            open("reminder", { requestId: task.requestId });
          else open("request", { otId: task.otId });
        }}
      />
      <div
        className="coverage-filters"
        aria-label="Filtrar por estado del ítem"
      >
        {[
          { key: "all", label: "Todos los ítems", n: all.length, tone: "info" },
          {
            key: "missing",
            label: "Sin oferta vigente",
            n: stats.missing,
            tone: "red",
          },
          {
            key: "review",
            label: "Parciales / por revisar",
            n: stats.review,
            tone: "amber",
          },
          {
            key: "covered",
            label: "Cotizados",
            n: stats.covered,
            tone: "green",
          },
        ].map((f) => (
          <button
            key={f.key}
            aria-pressed={filter === f.key}
            className={filter === f.key ? "selected" : ""}
            onClick={() => setFilter(f.key)}
          >
            <span className={`filter-mark ${f.tone}`} />
            {f.label}
            <strong>{f.n}</strong>
          </button>
        ))}
      </div>
      <section className="panel coverage-panel" id="coverage-panel">
        <div className="section-title">
          <div>
            <h2>Cobertura por ítem y proveedor</h2>
            <p>
              Abre una oferta para ver su fuente o registrar el siguiente
              avance.
            </p>
          </div>
          <div className="view-toggle" aria-label="Tipo de vista">
            <button
              aria-pressed={layout === "matrix"}
              onClick={() => setLayout("matrix")}
            >
              <Grid2X2 size={15} />
              Matriz
            </button>
            <button
              aria-pressed={layout === "cards"}
              onClick={() => setLayout("cards")}
            >
              <List size={16} />
              Por ítem
            </button>
          </div>
        </div>
        <div className="matrix-tools">
          <label className="search">
            <Search size={17} />
            <input
              aria-label="Buscar ítem o referencia"
              placeholder="Buscar ítem o referencia…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <label className="provider-filter">
            <Filter size={15} />
            <select
              aria-label="Filtrar proveedor"
              value={supplierId}
              onChange={(e) => setSupplierId(e.target.value)}
            >
              <option value="">Todos los proveedores</option>
              {providers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <span className="result-count">
            {items.length} de {all.length} ítems
          </span>
        </div>
        <div className="operation-tools">
          <label>
            <ArrowDownWideNarrow size={16} />
            <span className="sr-only">Ordenar ítems</span>
            <select
              aria-label="Ordenar ítems"
              value={order}
              onChange={(e) => setOrder(e.target.value)}
            >
              <option value="priority">Pendientes primero</option>
              <option value="reference">Por referencia</option>
              <option value="description">Por descripción</option>
            </select>
          </label>
          <button aria-pressed={dense} onClick={() => setDense(!dense)}>
            <SlidersHorizontal size={15} />
            {dense ? "Vista compacta" : "Vista cómoda"}
          </button>
          <button
            disabled={!items.length || !shownProviders.length}
            onClick={() => {
              const url = URL.createObjectURL(
                new Blob([matrixCsv(s, ot.id, items, shownProviders)], {
                  type: "text/csv;charset=utf-8",
                }),
              );
              const anchor = document.createElement("a");
              anchor.href = url;
              anchor.download = `${ot.code.replace(/[^\w-]/g, "_")}-matriz-filtrada.csv`;
              anchor.click();
              setTimeout(() => URL.revokeObjectURL(url), 1000);
            }}
          >
            <Download size={15} />
            Exportar CSV
            <span className="export-count">
              {items.length * shownProviders.length}{" "}
              {items.length * shownProviders.length === 1 ? "fila" : "filas"}
            </span>
          </button>
        </div>
        {(filter !== "all" || query || supplierId) && (
          <div className="active-filters" aria-label="Filtros activos">
            <span>Viendo:</span>
            {filter !== "all" && (
              <button
                onClick={() => setFilter("all")}
                aria-label="Quitar filtro de estado"
              >
                {
                  {
                    missing: "Sin oferta",
                    review: "Parciales / por revisar",
                    covered: "Cotizados",
                    open: "Pendientes",
                  }[filter]
                }
                <X size={12} />
              </button>
            )}
            {supplierId && (
              <button
                onClick={() => setSupplierId("")}
                aria-label="Quitar filtro de proveedor"
              >
                {providers.find((p) => p.id === supplierId)?.name}
                <X size={12} />
              </button>
            )}
            {query && (
              <button onClick={() => setQuery("")} aria-label="Quitar búsqueda">
                “{query}”<X size={12} />
              </button>
            )}
            <button
              className="text-button"
              onClick={() => {
                setFilter("all");
                setSupplierId("");
                setQuery("");
              }}
            >
              Limpiar todo
            </button>
          </div>
        )}
        {layout === "matrix" ? (
          <div
            className="table-scroll quote-matrix-scroll"
            tabIndex={0}
            aria-label="Matriz de ofertas; desplaza horizontalmente para ver proveedores"
          >
            <table className="matrix improved-matrix">
              <thead>
                <tr>
                  <th scope="col">Ítem y cantidad requerida</th>
                  {shownProviders.map((p) => (
                    <th key={p.id} scope="col">
                      {p.name}
                      <small>{channelLabel(p.channel)}</small>
                      <span className="column-coverage">
                        {requests
                          .filter((r) => r.supplierId === p.id)
                          .map((r) => {
                            const summary = requestSummary(s, r.id);
                            return `${summary.covered}/${summary.total} cotizados`;
                          })
                          .join(" · ")}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pageItems.map((i) => (
                  <tr key={i.id}>
                    <th scope="row">
                      <span className="item-code">{i.code}</span>
                      <strong>{i.description}</strong>
                      <small>
                        Necesitas {i.quantity} {i.unit}
                      </small>
                      <Status
                        {...itemSummary(s, i.id, undefined, supplierId)}
                      />
                    </th>
                    {shownProviders.map((p) => (
                      <td key={p.id}>
                        <CellButton i={i} p={p} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="item-offer-cards">
            {pageItems.map((i) => (
              <article className="item-offer-card" key={i.id}>
                <div className="item-card-heading">
                  <div>
                    <span className="item-code">{i.code}</span>
                    <h3>{i.description}</h3>
                    <p>
                      Necesitas{" "}
                      <strong>
                        {i.quantity} {i.unit}
                      </strong>
                    </p>
                  </div>
                  <Status {...itemSummary(s, i.id, undefined, supplierId)} />
                </div>
                <div className="item-providers">
                  {shownProviders.map((p) => (
                    <div className="item-provider" key={p.id}>
                      <div className="provider-name">
                        <strong>{p.name}</strong>
                        <small>{channelLabel(p.channel)}</small>
                      </div>
                      <CellButton i={i} p={p} />
                    </div>
                  ))}
                </div>
              </article>
            ))}
          </div>
        )}
        {items.length > 50 && (
          <div className="table-pagination">
            <button
              disabled={!pageNumber}
              onClick={() => setPage({ key: pageKey, number: pageNumber - 1 })}
            >
              Ítems anteriores
            </button>
            <span>
              {pageNumber * 50 + 1}–
              {Math.min(items.length, (pageNumber + 1) * 50)} de {items.length}{" "}
              ítems
            </span>
            <button
              disabled={(pageNumber + 1) * 50 >= items.length}
              onClick={() => setPage({ key: pageKey, number: pageNumber + 1 })}
            >
              Ítems siguientes
            </button>
          </div>
        )}
        {!items.length && (
          <div className="empty">
            <Search />
            <h3>
              {all.length
                ? "No hay ítems con estos filtros"
                : "Esta OT todavía no tiene ítems"}
            </h3>
            <p>
              {all.length
                ? "Cambia el estado, el proveedor o la búsqueda."
                : "Añade una referencia, descripción, cantidad y unidad para empezar."}
            </p>
            {all.length ? (
              <button
                onClick={() => {
                  setQuery("");
                  setFilter("all");
                  setSupplierId("");
                }}
              >
                <X size={14} />
                Limpiar filtros
              </button>
            ) : (
              <button
                disabled={!canWrite}
                onClick={() => open("item", { otId: ot.id })}
              >
                Añadir ítem
              </button>
            )}
          </div>
        )}
        <div className="color-guide">
          <span>
            <CheckCircle2 size={14} />
            Verde: cotizado y revisado
          </span>
          <span>
            <AlertTriangle size={14} />
            Amarillo: parcial o por revisar
          </span>
          <span>
            <AlertCircle size={14} />
            Rojo: falta oferta vigente
          </span>
          <span className="legend-gray">
            <AlertCircle size={14} />
            Gris: no solicitado
          </span>
        </div>
        <div className="panel-footer">
          Los precios son unitarios, en su moneda original. Recibir una
          respuesta no completa una cotización. Las alternativas no se suman.
        </div>
      </section>
      <div className="section-title supplier-section-title">
        <div>
          <h2>Seguimiento a proveedores</h2>
          <p>Estado de respuesta y próxima acción de esta OT.</p>
        </div>
        <span className="count">
          {
            requests.filter((r) => !supplierId || r.supplierId === supplierId)
              .length
          }{" "}
          {requests.filter((r) => !supplierId || r.supplierId === supplierId)
            .length === 1
            ? "solicitud"
            : "solicitudes"}
        </span>
      </div>
      <div className="supplier-followups">
        {requests
          .filter((r) => !supplierId || r.supplierId === supplierId)
          .map((r) => {
            const p = s.suppliers.find((p) => p.id === r.supplierId)!,
              summary = requestSummary(s, r.id),
              deadline = deadlineLabel(r.dueAt),
              activity = requestActivity(s, r.id);
            return (
              <article className="panel supplier-followup" key={r.id}>
                <div className="supplier-followup-heading">
                  <div className="supplier-initials">{p.name.slice(0, 2)}</div>
                  <div>
                    <h3>{p.name}</h3>
                    <span>
                      Canal preferido: {channelLabel(p.channel)} · {p.contact}
                    </span>
                  </div>
                </div>
                <Status tone={summary.tone} label={summary.label} />
                <div className="supplier-coverage">
                  <strong>
                    {summary.covered}
                    <small>/{summary.total}</small>
                  </strong>
                  <span>ítems cotizados</span>
                  <span className="supplier-outstanding">
                    {summary.partial ? `${summary.partial} parcial · ` : ""}
                    {summary.review ? `${summary.review} por revisar · ` : ""}
                    {summary.missing} sin oferta
                  </span>
                </div>
                <div className="supplier-activity">
                  <span>
                    <MessageSquare size={14} />
                    {activity.messageCount}{" "}
                    {activity.messageCount === 1
                      ? "respuesta registrada"
                      : "respuestas registradas"}
                  </span>
                  <small>
                    {activity.lastReceivedAt
                      ? `Última recepción: ${localDateTime(activity.lastReceivedAt)} · Lima`
                      : "Todavía no hay una respuesta registrada."}
                  </small>
                </div>
                <div className="next-step">
                  <span>PRÓXIMO PASO</span>
                  <p>{summary.nextAction}</p>
                  {activity.nextReminder ? (
                    <small>
                      <Clock3 size={13} />
                      {activity.nextReminder.owner} ·{" "}
                      {localDateTime(activity.nextReminder.dueAt)} · Lima
                    </small>
                  ) : (
                    <small>Sin recordatorio programado.</small>
                  )}
                  {activity.overdueReminders > 0 && (
                    <span className="overdue-action-label">
                      {activity.overdueReminders}{" "}
                      {activity.overdueReminders === 1
                        ? "recordatorio vencido"
                        : "recordatorios vencidos"}
                    </span>
                  )}
                </div>
                <div className="supplier-due">
                  <span>
                    {r.sentAt
                      ? "Envío registrado"
                      : "Envío manual por registrar"}
                  </span>
                  <span className={deadline.tone}>{deadline.label}</span>
                </div>
                <div className="actions wrap">
                  <button
                    disabled={
                      !canWrite ||
                      busy ||
                      !all.some((i) => !r.itemIds.includes(i.id))
                    }
                    onClick={() => open("requestItems", { requestId: r.id })}
                  >
                    <Plus size={15} />
                    Añadir faltantes a solicitud
                  </button>
                  <button
                    disabled={!canWrite || busy}
                    onClick={() => open("message", { requestId: r.id })}
                  >
                    <MessageSquare size={15} />
                    Registrar respuesta
                  </button>
                  <button
                    disabled={!canWrite || busy}
                    onClick={() => open("reminder", { requestId: r.id })}
                  >
                    <Clock3 size={15} />
                    Recordatorio
                  </button>
                  <button
                    title="Copiar borrador para el canal habitual"
                    aria-label={`Copiar seguimiento de ${p.name}`}
                    onClick={() => copy(followup(s, r))}
                  >
                    <Copy size={15} />
                  </button>
                  {summary.received && (
                    <button
                      className="text-button"
                      onClick={() => onSource(r.id)}
                    >
                      Ver conversación <ArrowUpRight size={15} />
                    </button>
                  )}
                  {!r.sentAt && (
                    <button
                      className="text-button"
                      disabled={!canWrite}
                      onClick={() =>
                        run(() => command({ type: "requestSent", id: r.id }))
                      }
                    >
                      Registrar envío manual
                    </button>
                  )}
                </div>
              </article>
            );
          })}
      </div>
      {!requests.length && (
        <div className="info-note">
          <MessageSquare size={18} />
          Selecciona proveedores con «Solicitar a proveedor» para comparar sus
          respuestas.
        </div>
      )}
    </div>
  );
}
