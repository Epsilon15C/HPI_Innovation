import { useEffect, useRef, useState } from "react";
import { ChevronDown, Plus } from "lucide-react";
import {
  componentPatch,
  componentSignature,
  filterComponentCatalog,
  type HydraulicComponent,
} from "../../../shared/component-catalog";
import { listComponentCatalog } from "../services/componentCatalog";
import type { Evaluation } from "../types/hpi";
import { ComponentCatalogCreateDialog } from "./ComponentCatalogDialogs";

export function ComponentDescriptionField({
  current,
  onUpdate,
}: {
  current: Evaluation;
  onUpdate: (patch: Partial<Evaluation>) => void;
}) {
  const [rows, setRows] = useState<HydraulicComponent[]>([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const loadCatalog = async () => {
    try {
      const items = await listComponentCatalog();
      setRows(items);
    } catch {
      // Mantiene edición manual libre cuando la API local no está disponible
    }
  };

  useEffect(() => {
    void loadCatalog();
  }, []);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("pointerdown", handleOutside);
    return () => document.removeEventListener("pointerdown", handleOutside);
  }, []);

  const searchTerm = (current.descripcion || "").trim();
  const filtered = filterComponentCatalog(rows, searchTerm);
  const currentSignature = componentSignature(current);
  const filled = searchTerm.length > 0;
  const state = filled ? "green" : "red";

  const chooseComponent = (item: HydraulicComponent) => {
    onUpdate(componentPatch(item.data));
    setDropdownOpen(false);
  };

  return (
    <>
      <div
        ref={containerRef}
        className={`field field-${state} field-wide`}
        style={{ position: "relative" }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span>
            Descripción del componente
            <small className="field-state">
              {filled ? "✓" : "Obligatorio"}
            </small>
          </span>
          <button
            type="button"
            className="text-link"
            style={{
              fontSize: "12px",
              display: "inline-flex",
              alignItems: "center",
              gap: "3px",
              border: "none",
              background: "transparent",
              color: "#0284c7",
              cursor: "pointer",
              padding: "0 4px",
              fontWeight: 600,
            }}
            onClick={() => setCreating(true)}
          >
            <Plus size={14} /> Agregar nuevo componente
          </button>
        </div>

        <div style={{ display: "flex", position: "relative", width: "100%" }}>
          <input
            value={current.descripcion || ""}
            placeholder="Escribe para buscar o selecciona de la lista…"
            aria-required="true"
            onChange={(e) => {
              setDropdownOpen(true);
              onUpdate({ descripcion: e.target.value });
            }}
            onFocus={() => {
              if (rows.length > 0) setDropdownOpen(true);
            }}
            style={{
              width: "100%",
              paddingRight: rows.length > 0 ? "34px" : undefined,
            }}
          />
          {rows.length > 0 && (
            <button
              type="button"
              aria-label="Ver componentes registrados"
              onClick={() => setDropdownOpen((prev) => !prev)}
              style={{
                position: "absolute",
                right: "4px",
                top: "50%",
                transform: "translateY(-50%)",
                background: "transparent",
                border: "none",
                color: "#64748b",
                cursor: "pointer",
                padding: "6px",
                display: "flex",
                alignItems: "center",
              }}
            >
              <ChevronDown size={16} />
            </button>
          )}
        </div>

        {dropdownOpen && (
          <div
            style={{
              position: "absolute",
              top: "100%",
              left: 0,
              right: 0,
              zIndex: 1000,
              background: "#ffffff",
              border: "1px solid #cbd5e1",
              borderRadius: "6px",
              boxShadow: "0 4px 16px rgba(0,0,0,0.12)",
              marginTop: "4px",
              maxHeight: "240px",
              overflowY: "auto",
            }}
          >
            <div
              style={{
                padding: "7px 12px",
                fontSize: "11px",
                fontWeight: 700,
                color: "#64748b",
                background: "#f8fafc",
                borderBottom: "1px solid #e2e8f0",
              }}
            >
              {searchTerm
                ? `Coincidencias encontradas (${filtered.length})`
                : `Componentes registrados (${rows.length})`}
            </div>

            {filtered.length > 0 ? (
              filtered.map((item) => {
                const isSelected = componentSignature(item.data) === currentSignature;
                const brandModel = [item.data.marca, item.data.modelo]
                  .filter(Boolean)
                  .join(" · ");
                const extras = [
                  item.data.parte ? `N/P ${item.data.parte}` : "",
                  item.data.aplicacion,
                ]
                  .filter(Boolean)
                  .join(" · ");

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => chooseComponent(item)}
                    style={{
                      display: "block",
                      width: "100%",
                      textAlign: "left",
                      padding: "8px 12px",
                      border: "none",
                      borderBottom: "1px solid #f1f5f9",
                      background: isSelected ? "#e0f2fe" : "transparent",
                      color: isSelected ? "#0369a1" : "#1e293b",
                      cursor: "pointer",
                      fontSize: "12px",
                    }}
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.background = isSelected
                        ? "#e0f2fe"
                        : "#f8fafc")
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.background = isSelected
                        ? "#e0f2fe"
                        : "transparent")
                    }
                  >
                    <div style={{ fontWeight: 600 }}>{item.data.descripcion}</div>
                    {brandModel && (
                      <div
                        style={{
                          fontSize: "11px",
                          fontWeight: 600,
                          color: isSelected ? "#0369a1" : "#0f172a",
                          marginTop: "2px",
                        }}
                      >
                        {brandModel}
                      </div>
                    )}
                    {extras && (
                      <small style={{ color: "#64748b", fontSize: "11px" }}>
                        {extras}
                      </small>
                    )}
                  </button>
                );
              })
            ) : (
              <div
                style={{
                  padding: "12px 14px",
                  fontSize: "12px",
                  color: "#64748b",
                  textAlign: "center",
                }}
              >
                No hay componentes registrados que coincidan con &ldquo;
                {current.descripcion}&rdquo;
              </div>
            )}

            <div
              style={{
                padding: "6px",
                background: "#f8fafc",
                borderTop: "1px solid #e2e8f0",
              }}
            >
              <button
                type="button"
                className="outline"
                style={{
                  width: "100%",
                  justifyContent: "center",
                  fontSize: "12px",
                  padding: "6px",
                }}
                onClick={() => {
                  setDropdownOpen(false);
                  setCreating(true);
                }}
              >
                <Plus size={14} />{" "}
                {searchTerm
                  ? `Registrar "${searchTerm}" como nuevo componente`
                  : "Agregar nuevo componente"}
              </button>
            </div>
          </div>
        )}
      </div>

      {creating && (
        <ComponentCatalogCreateDialog
          initial={{
            descripcion: current.descripcion || "",
            marca: current.marca || "",
            modelo: current.modelo || "",
            parte: current.parte || "",
            aplicacion: current.aplicacion || "",
          }}
          onClose={() => setCreating(false)}
          onSaved={(saved) => {
            setRows((prev) =>
              [saved, ...prev.filter((item) => item.id !== saved.id)].sort(
                (a, b) =>
                  a.data.descripcion.localeCompare(b.data.descripcion, "es") ||
                  a.data.marca.localeCompare(b.data.marca, "es") ||
                  a.data.modelo.localeCompare(b.data.modelo, "es"),
              ),
            );
            chooseComponent(saved);
          }}
          onUseLocal={(data) => {
            onUpdate(componentPatch(data));
            setDropdownOpen(false);
          }}
        />
      )}
    </>
  );
}
