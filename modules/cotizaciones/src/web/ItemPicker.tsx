import React, { useState } from "react";
import type { State } from "../shared/domain";

/** La selección pertenece al formulario; cambiar página no la elimina. */
export function ItemPicker({
  items,
  selected,
  onChange,
}: {
  items: State["items"];
  selected: string[];
  onChange: (ids: string[]) => void;
}) {
  const [query, setQuery] = useState(""),
    [page, setPage] = useState(0);
  const filtered = items.filter((i) =>
      `${i.code} ${i.description}`
        .toLocaleLowerCase()
        .includes(query.toLocaleLowerCase()),
    ),
    current = Math.min(page, Math.max(0, Math.ceil(filtered.length / 50) - 1)),
    visible = filtered.slice(current * 50, current * 50 + 50);
  return (
    <fieldset className="item-picker">
      <legend>Ítems a solicitar · {selected.length} seleccionados</legend>
      <input
        aria-label="Buscar ítems a solicitar"
        placeholder="Buscar referencia o descripción…"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setPage(0);
        }}
      />
      <div className="actions wrap">
        <button
          type="button"
          disabled={!filtered.length}
          onClick={() =>
            onChange([...new Set([...selected, ...filtered.map((i) => i.id)])])
          }
        >
          Seleccionar {filtered.length}{" "}
          {filtered.length === 1 ? "resultado" : "resultados"}
        </button>
        <button
          type="button"
          disabled={!selected.length}
          onClick={() => onChange([])}
        >
          Limpiar selección
        </button>
      </div>
      <div className="item-picker-list">
        {visible.map((i) => (
          <label className="checkline" key={i.id}>
            <input
              type="checkbox"
              checked={selected.includes(i.id)}
              onChange={(e) =>
                onChange(
                  e.target.checked
                    ? [...selected, i.id]
                    : selected.filter((id) => id !== i.id),
                )
              }
            />
            {i.code} · {i.description} · {i.quantity} {i.unit}
          </label>
        ))}
      </div>
      {!filtered.length && (
        <p className="muted">No hay ítems pendientes que coincidan.</p>
      )}
      {filtered.length > 50 && (
        <div className="actions wrap">
          <button
            type="button"
            disabled={!current}
            onClick={() => setPage(current - 1)}
          >
            Ítems anteriores
          </button>
          <span>
            {current * 50 + 1}–{Math.min(filtered.length, (current + 1) * 50)}{" "}
            de {filtered.length}
          </span>
          <button
            type="button"
            disabled={(current + 1) * 50 >= filtered.length}
            onClick={() => setPage(current + 1)}
          >
            Ítems siguientes
          </button>
        </div>
      )}
      <small>
        La selección se conserva entre páginas y búsquedas. Este registro no
        envía mensajes.
      </small>
    </fieldset>
  );
}
