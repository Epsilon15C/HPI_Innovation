import React, { useState } from "react";
import {
  ArrowUpRight,
  CircleCheck,
  ListTodo,
  ChevronDown,
  Clock3,
  AlertTriangle,
  UserRound,
} from "lucide-react";
import { attentionItems, type Attention } from "../shared/operations";
import type { State } from "../shared/domain";

export function AttentionCenter({
  state,
  otId,
  onAction,
  canWrite,
}: {
  state: State;
  otId?: string;
  onAction: (task: Attention) => void;
  canWrite: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const tasks = attentionItems(state, otId);
  const urgent = tasks.filter((t) => t.tone === "red").length;
  return (
    <section className="panel attention-center" aria-label="Centro de atención">
      <div className="attention-heading">
        <span className="attention-symbol">
          <ListTodo size={21} />
        </span>
        <div>
          <h2>Tu siguiente paso</h2>
          <p>
            {tasks.length
              ? `${tasks.length} ${tasks.length === 1 ? "acción sugerida" : "acciones sugeridas"} · ${urgent} con plazo vencido`
              : "Seguimiento al día. Revisa las ofertas antes de decidir."}
          </p>
        </div>
        <span
          className={`badge ${urgent ? "red" : tasks.length ? "amber" : "green"}`}
        >
          {urgent
            ? "Atender primero"
            : tasks.length
              ? "Por organizar"
              : "Al día"}
        </span>
      </div>
      {tasks.length ? (
        <div className="attention-list">
          {(expanded ? tasks : tasks.slice(0, 3)).map((task) => (
            <article className={`attention-row ${task.tone}`} key={task.id}>
              <span className="attention-row-icon">
                {task.kind === "reminder" ? (
                  <Clock3 size={17} />
                ) : (
                  <AlertTriangle size={17} />
                )}
              </span>
              <div className="attention-text">
                <strong>{task.title}</strong>
                <p>{task.detail}</p>
                <small>
                  <span className="context-tag">
                    {state.ots.find((o) => o.id === task.otId)?.code}
                  </span>
                  <UserRound size={12} />
                  {task.owner}
                </small>
              </div>
              <button disabled={!canWrite} onClick={() => onAction(task)}>
                {task.action}
                <ArrowUpRight size={14} />
              </button>
            </article>
          ))}
        </div>
      ) : (
        <div className="attention-empty">
          <CircleCheck size={18} />
          No hay acciones atrasadas ni proveedores pendientes de programar.
        </div>
      )}
      {tasks.length > 3 && (
        <button
          className="attention-more text-button"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? "Mostrar menos" : `Ver ${tasks.length - 3} acciones más`}
          <ChevronDown size={15} />
        </button>
      )}
    </section>
  );
}
