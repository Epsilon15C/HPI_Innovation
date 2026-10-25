import React, { useState } from "react";
import {
  Clock3,
  Check,
  Copy,
  Search,
  Plus,
  ArrowUpRight,
  CalendarClock,
  Bell,
} from "lucide-react";
import { type State, type Command, followup } from "../shared/domain";
import { deadlineLabel, channelLabel } from "../shared/presentation";
import { Status } from "./QuotationBoard";
type Props = {
  state: State;
  canWrite: boolean;
  busy: boolean;
  exampleMode: boolean;
  open: (kind: string, data?: unknown) => void;
  command: (c: Command) => Promise<void>;
  run: (fn: () => Promise<void>) => void;
  copy: (text: string) => void;
  onSource: (requestId: string) => void;
};
const when = (v: string) =>
  new Intl.DateTimeFormat("es-PE", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Lima",
  }).format(new Date(v));
export function ReminderAgenda({
  state: s,
  canWrite,
  busy,
  exampleMode,
  open,
  command,
  run,
  copy,
  onSource,
}: Props) {
  const [filter, setFilter] = useState("open"),
    [query, setQuery] = useState(""),
    [owner, setOwner] = useState(""),
    now = Date.now(),
    due = s.reminders.filter((r) => !r.done && Date.parse(r.dueAt) <= now),
    planned = s.reminders.filter((r) => !r.done && Date.parse(r.dueAt) > now),
    done = s.reminders.filter((r) => r.done);
  const context = (r: State["reminders"][number]) => {
    const request = s.requests.find((q) => q.id === r.requestId)!,
      ot = s.ots.find((o) => o.id === request.otId)!,
      supplier = s.suppliers.find((p) => p.id === request.supplierId)!;
    return { request, ot, supplier };
  };
  const visible = s.reminders
    .filter(
      (r) =>
        filter === "all" ||
        (filter === "open" && !r.done) ||
        (filter === "due" && due.includes(r)) ||
        (filter === "planned" && planned.includes(r)) ||
        (filter === "done" && r.done),
    )
    .filter((r) => !owner || r.owner === owner)
    .filter((r) => {
      const { ot, supplier } = context(r);
      return `${ot.code} ${supplier.name} ${r.owner} ${r.note}`
        .toLowerCase()
        .includes(query.toLowerCase());
    })
    .slice()
    .sort(
      (a, b) =>
        Number(a.done) - Number(b.done) || a.dueAt.localeCompare(b.dueAt),
    );
  return (
    <div className="reminder-agenda">
      <div className="agenda-summary">
        <div>
          <Clock3 />
          <strong>{due.length}</strong>
          <span>Vencidos · atender primero</span>
        </div>
        <div>
          <CalendarClock />
          <strong>{planned.length}</strong>
          <span>Programados</span>
        </div>
        <div>
          <Check />
          <strong>{done.length}</strong>
          <span>Completados</span>
        </div>
      </div>
      <section className="panel">
        <div className="section-title">
          <div>
            <h2>Agenda de ventas</h2>
            <p>
              {exampleMode
                ? "Prueba completar o posponer un recordatorio; el historial refleja el cambio durante esta visita."
                : "Asigna una próxima acción a cada proveedor y conserva cada avance en el historial."}
            </p>
          </div>
          <button
            className="primary"
            disabled={!canWrite}
            onClick={() => open("reminder")}
          >
            <Plus size={16} />
            Nuevo recordatorio
          </button>
        </div>
        <div className="agenda-filters" aria-label="Estado de recordatorios">
          {[
            ["open", "Pendientes", s.reminders.length - done.length],
            ["due", "Vencidos", due.length],
            ["planned", "Programados", planned.length],
            ["done", "Completados", done.length],
            ["all", "Todos", s.reminders.length],
          ].map(([value, label, n]) => (
            <button
              key={value}
              aria-pressed={filter === value}
              className={filter === value ? "selected" : ""}
              onClick={() => setFilter(String(value))}
            >
              {label}
              <span>{n}</span>
            </button>
          ))}
        </div>
        <div className="matrix-tools">
          <label className="search">
            <Search size={17} />
            <input
              aria-label="Buscar recordatorios"
              placeholder="Buscar OT, proveedor o próxima acción…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <select
            aria-label="Filtrar responsable"
            value={owner}
            onChange={(e) => setOwner(e.target.value)}
          >
            <option value="">Todos los responsables</option>
            {[...new Set(s.reminders.map((r) => r.owner))].map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
          <span className="result-count">{visible.length} acciones</span>
        </div>
        <div className="reminder-list">
          {visible.map((r) => {
            const { request, ot, supplier } = context(r),
              status = deadlineLabel(r.dueAt, r.done);
            return (
              <article
                className={`reminder-card ${r.done ? "is-done" : ""}`}
                key={r.id}
              >
                <div className={`reminder-icon ${status.tone}`}>
                  {r.done ? <Check size={19} /> : <Clock3 size={19} />}
                </div>
                <div className="reminder-content">
                  <div className="reminder-top">
                    <span className="item-code">{ot.code}</span>
                    <Status {...status} />
                  </div>
                  <h3>{supplier.name}</h3>
                  <p className="reminder-note">{r.note}</p>
                  <div className="reminder-meta">
                    <span>
                      <strong>Responsable</strong>
                      {r.owner}
                    </span>
                    <span>
                      <strong>Fecha · Lima</strong>
                      {when(r.dueAt)}
                    </span>
                    <span>
                      <strong>Canal</strong>
                      {channelLabel(supplier.channel)}
                    </span>
                  </div>
                  <div className="actions wrap">
                    <button
                      className={r.done ? "" : "primary"}
                      disabled={!canWrite || r.done || busy}
                      onClick={() =>
                        run(() => command({ type: "reminderDone", id: r.id }))
                      }
                    >
                      <Check size={15} />
                      {r.done ? "Completado" : "Marcar completado"}
                    </button>
                    <button
                      disabled={!canWrite || busy}
                      onClick={() => open("reschedule", r)}
                    >
                      <CalendarClock size={15} />
                      Reprogramar
                    </button>
                    {!r.done && (
                      <button
                        disabled={!canWrite || busy}
                        onClick={() =>
                          run(() =>
                            command({
                              type: "reminderReschedule",
                              id: r.id,
                              dueAt: new Date(
                                Date.now() + 86400000,
                              ).toISOString(),
                            }),
                          )
                        }
                      >
                        Posponer 1 día
                      </button>
                    )}
                    <button onClick={() => copy(followup(s, request))}>
                      <Copy size={15} />
                      Copiar seguimiento
                    </button>
                    {s.messages.some((m) => m.requestId === request.id) && (
                      <button
                        className="text-button"
                        onClick={() => onSource(request.id)}
                      >
                        Ver conversación <ArrowUpRight size={15} />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        {!visible.length && (
          <div className="empty">
            <Bell />
            <h3>No hay acciones con estos filtros</h3>
            <p>
              Cambia el estado, la búsqueda o el responsable para consultar
              otras acciones.
            </p>
            <button
              onClick={() => {
                setFilter("all");
                setQuery("");
                setOwner("");
              }}
            >
              Ver todas
            </button>
          </div>
        )}
        <div className="panel-footer">
          {exampleMode
            ? "Ejemplo temporal: no genera mensajes ni notificaciones externas."
            : "Los avisos internos se generan con la aplicación encendida. Los envíos automáticos por correo o WhatsApp requieren conectar su canal."}
        </div>
      </section>
    </div>
  );
}
