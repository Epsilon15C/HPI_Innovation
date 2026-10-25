import React, { useState } from "react";
import {
  Search,
  X,
  ChevronRight,
  CalendarDays,
  UserRound,
  Clock3,
} from "lucide-react";
import type { State } from "../shared/domain";
import { workOrderOverview } from "../shared/visibility";
import { Status } from "./QuotationBoard";

export function WorkOrderOverview({
  state,
  onSelect,
  onCreate,
  canWrite,
}: {
  state: State;
  onSelect: (id: string) => void;
  onCreate: () => void;
  canWrite: boolean;
}) {
  const [query, setQuery] = useState(""),
    [filter, setFilter] = useState("all");
  const { rows, counts } = workOrderOverview(state, query, filter);
  const clear = () => {
    setQuery("");
    setFilter("all");
  };
  return (
    <section className="panel work-order-overview">
      <div className="section-title">
        <div>
          <h2>Órdenes de trabajo</h2>
          <p>Encuentra lo que necesita seguimiento.</p>
        </div>
        <span className="count">{counts.all} OT</span>
      </div>
      <label className="search">
        <Search size={17} />
        <input
          aria-label="Buscar OT, cliente o responsable"
          placeholder="OT, cliente o responsable…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <div
        className="ot-quick-filters"
        role="group"
        aria-label="Estado de las órdenes"
      >
        {(
          [
            ["all", "Todas", counts.all],
            ["open", "Pendientes", counts.open],
            ["urgent", "Acciones vencidas", counts.urgent],
            ["complete", "Completas", counts.complete],
          ] as const
        ).map(([key, label, count]) => (
          <button
            key={key}
            aria-pressed={filter === key}
            className={key === "urgent" ? "urgent-filter" : ""}
            onClick={() => setFilter(key)}
          >
            {label}
            <strong>{count}</strong>
          </button>
        ))}
      </div>
      <p className="overview-result" role="status">
        {rows.length} de {counts.all} OT
        {query || filter !== "all" ? " con estos filtros" : " registradas"}
      </p>
      {rows.map(({ ot, progress, complete, overdueActions }) => (
        <button
          className="ot-row operational-ot-row"
          key={ot.id}
          onClick={() => onSelect(ot.id)}
          aria-label={`Abrir ${ot.code} · ${ot.client}`}
        >
          <div className="ot-row-main">
            <div className="ot-code">
              {ot.code}
              <span>{ot.client}</span>
            </div>
            <Status
              tone={complete ? "green" : "amber"}
              label={complete ? "Cotización completa" : "En seguimiento"}
            />
            <ChevronRight size={18} />
          </div>
          <div className="ot-progress">
            <div>
              <strong>
                {progress.covered} de {progress.total} ítems cotizados
              </strong>
              <span>{progress.percent}%</span>
            </div>
            <progress
              value={progress.percent}
              max={100}
              aria-label={`Cobertura de ${ot.code}`}
            />
          </div>
          <div className="ot-row-meta">
            <span>
              <UserRound size={13} />
              {ot.owner}
            </span>
            <span>
              <CalendarDays size={13} />
              Requerido {ot.neededAt.split("-").reverse().join("/")}
            </span>
            {overdueActions > 0 && (
              <span className="overdue-action-label">
                <Clock3 size={13} />
                {overdueActions}{" "}
                {overdueActions === 1 ? "acción vencida" : "acciones vencidas"}
              </span>
            )}
          </div>
        </button>
      ))}
      {!rows.length && (
        <div className="empty">
          <Search />
          <h3>
            {counts.all
              ? "No hay OT con estos filtros"
              : "Empieza con una orden de trabajo"}
          </h3>
          <p>
            {counts.all
              ? "Prueba otro cliente o responsable, o vuelve a ver todas."
              : "Registra la OT y añade sus ítems para empezar."}
          </p>
          {counts.all ? (
            <button onClick={clear}>
              <X size={14} />
              Limpiar filtros de OT
            </button>
          ) : (
            <button disabled={!canWrite} onClick={onCreate}>
              Crear OT
            </button>
          )}
        </div>
      )}
      <div className="panel-footer">
        Completa significa oferta suficiente y revisada para cada ítem. Las
        acciones de ventas se atienden por separado.
      </div>
    </section>
  );
}
