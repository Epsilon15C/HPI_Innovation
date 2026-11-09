import { useEffect, useRef, useState } from "react";
import type { Evaluation } from "../types/hpi";
import type { Customer } from "../../../shared/customer";
import { listCustomers } from "../services/customers";
import {
  CustomerCreateDialog,
  ContactCreateDialog,
} from "./ReferenceCreateDialogs";
import { DatePickerField } from "./DatePickerField";
import { ChevronDown, Plus, UserPlus } from "lucide-react";

interface GeneralHeaderFieldsProps {
  current: Evaluation;
  onUpdate: (patch: Partial<Evaluation>) => void;
}

export function GeneralHeaderFields({
  current,
  onUpdate,
}: GeneralHeaderFieldsProps) {
  const [rows, setRows] = useState<Customer[]>([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [creating, setCreating] = useState<"cliente" | "contacto" | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    listCustomers()
      .then((data) => {
        if (alive) setRows(data);
      })
      .catch(() => {
        /* Fallback silencioso a entrada manual */
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!dropdownOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("pointerdown", handleClickOutside);
    return () =>
      document.removeEventListener("pointerdown", handleClickOutside);
  }, [dropdownOpen]);

  const selectedCustomer =
    rows.find((r) => r.id === current.customerId) ||
    rows.find(
      (r) =>
        r.data.name.trim().toLowerCase() ===
        (current.cliente || "").trim().toLowerCase(),
    );

  const chooseCustomer = (customer?: Customer) => {
    if (!customer) {
      onUpdate({
        customerId: undefined,
        customerSnapshot: undefined,
        contactSnapshot: undefined,
      });
      return;
    }
    onUpdate({
      cliente: customer.data.name,
      customerId: customer.id,
      customerSnapshot: {
        name: customer.data.name,
        ruc: customer.data.ruc,
        address: customer.data.address,
      },
      contactSnapshot: undefined,
      atencion: customer.data.contacts?.[0]?.name || current.atencion || "",
    });
    setDropdownOpen(false);
  };

  const handleManualCustomerChange = (val: string) => {
    setDropdownOpen(true);
    const matched = rows.find(
      (r) => r.data.name.trim().toLowerCase() === val.trim().toLowerCase(),
    );
    if (matched) {
      onUpdate({
        cliente: val,
        customerId: matched.id,
        customerSnapshot: {
          name: matched.data.name,
          ruc: matched.data.ruc,
          address: matched.data.address,
        },
      });
    } else {
      onUpdate({
        cliente: val,
        customerId: undefined,
        customerSnapshot: undefined,
      });
    }
  };

  // Filtrado dinámico en tiempo real según lo que escribe el usuario
  const searchTerm = (current.cliente || "").trim().toLowerCase();
  const filteredCustomers = searchTerm
    ? rows.filter(
        (c) =>
          c.data.name.toLowerCase().includes(searchTerm) ||
          (c.data.ruc && c.data.ruc.includes(searchTerm)),
      )
    : rows;

  const contacts = selectedCustomer?.data.contacts || [];

  const filledCustomer = Boolean(current.cliente?.trim());
  const customerState = filledCustomer ? "green" : "red";

  const filledOt = Boolean(current.ot?.trim());
  const otState = filledOt ? "green" : "red";

  const filledContact = Boolean(current.atencion?.trim());
  const contactState = filledContact ? "green" : "yellow";

  const filledRef = Boolean(current.referencia?.trim());
  const refState = filledRef ? "green" : "yellow";

  const filledGuia = Boolean(current.guia?.trim());
  const guiaState = filledGuia ? "green" : "yellow";

  return (
    <>
      <div className="grid-2 general-header-grid" style={{ gap: "20px 14px" }}>
        {/* Fila 1 - Columna Izquierda: Cliente / Razón Social con buscador dinámico */}
        <div
          ref={containerRef}
          className={`field field-${customerState}`}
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
              Cliente / Razón Social
              <small className="field-state">
                {filledCustomer ? "✓" : "Obligatorio"}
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
              onClick={() => setCreating("cliente")}
            >
              <Plus size={14} /> Agregar nuevo cliente
            </button>
          </div>

          <div style={{ display: "flex", position: "relative", width: "100%" }}>
            <input
              value={current.cliente || ""}
              placeholder="Escribe para buscar o selecciona de la lista…"
              aria-required="true"
              onChange={(e) => handleManualCustomerChange(e.target.value)}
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
                aria-label="Ver clientes registrados"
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

          {/* Menú desplegable filtrado en tiempo real */}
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
                maxHeight: "220px",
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
                  ? `Coincidencias encontradas (${filteredCustomers.length})`
                  : `Clientes registrados (${rows.length})`}
              </div>

              {filteredCustomers.length > 0 ? (
                filteredCustomers.map((c) => {
                  const isSelected = c.id === current.customerId;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => chooseCustomer(c)}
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
                      <div style={{ fontWeight: 600 }}>{c.data.name}</div>
                      {c.data.ruc && (
                        <small style={{ color: "#64748b", fontSize: "11px" }}>
                          RUC: {c.data.ruc}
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
                  No hay clientes registrados que coincidan con &ldquo;
                  {current.cliente}&rdquo;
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
                    fontSize: "12px",
                    padding: "7px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "4px",
                  }}
                  onClick={() => {
                    setDropdownOpen(false);
                    setCreating("cliente");
                  }}
                >
                  <Plus size={14} />
                  {current.cliente?.trim()
                    ? `Registrar "${current.cliente.trim()}" como nuevo cliente`
                    : "Registrar nuevo cliente"}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Fila 1 - Columna Derecha: Orden de Trabajo (OT) */}
        <label className={`field field-${otState}`}>
          <span>
            Orden de Trabajo (OT)
            <small className="field-state">
              {filledOt ? "✓" : "Obligatorio"}
            </small>
          </span>
          <input
            value={current.ot || ""}
            placeholder="Ej: 2044"
            aria-required="true"
            onChange={(e) => onUpdate({ ot: e.target.value })}
          />
        </label>

        {/* Fila 2 - Columna Izquierda: Atención Sr. */}
        <div className={`field field-${contactState}`}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <span>
              Atención Sr.
              <small className="field-state">
                {filledContact ? "✓" : "Opcional"}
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
              onClick={() => setCreating("contacto")}
            >
              <UserPlus size={14} /> Contacto
            </button>
          </div>

          {contacts.length > 0 ? (
            <div style={{ display: "flex", gap: "6px" }}>
              <input
                value={current.atencion || ""}
                placeholder="Contacto o responsable"
                onChange={(e) => onUpdate({ atencion: e.target.value })}
                style={{ flex: 1 }}
              />
              <select
                value={current.contactSnapshot?.id || ""}
                onChange={(e) => {
                  const found = contacts.find((c) => c.id === e.target.value);
                  if (found) {
                    onUpdate({ atencion: found.name, contactSnapshot: found });
                  }
                }}
                style={{ width: "auto", maxWidth: "140px", fontSize: "12px" }}
                title="Seleccionar contacto registrado"
              >
                <option value="">Contactos...</option>
                {contacts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <input
              value={current.atencion || ""}
              placeholder="Contacto o responsable"
              onChange={(e) => onUpdate({ atencion: e.target.value })}
            />
          )}
        </div>

        {/* Fila 2 - Columna Derecha: Fecha de evaluación */}
        <DatePickerField
          fieldLabel="Fecha de evaluación"
          value={current.fecha}
          onChange={(fecha) => onUpdate({ fecha })}
        />

        {/* Fila 3 - Columna Izquierda: Referencia del cliente */}
        <label className={`field field-${refState}`}>
          <span>
            Referencia del cliente
            <small className="field-state">
              {filledRef ? "✓" : "Opcional"}
            </small>
          </span>
          <input
            value={current.referencia || ""}
            placeholder="Solicitud u orden de compra del cliente"
            onChange={(e) => onUpdate({ referencia: e.target.value })}
          />
        </label>

        {/* Fila 3 - Columna Derecha: N° Guía de remisión */}
        <label className={`field field-${guiaState}`}>
          <span>
            N° Guía de remisión
            <small className="field-state">
              {filledGuia ? "✓" : "Opcional"}
            </small>
          </span>
          <input
            value={current.guia || ""}
            placeholder="GR-XXXXX"
            onChange={(e) => onUpdate({ guia: e.target.value })}
          />
        </label>
      </div>

      {/* Diálogos modales para Cliente y Contacto */}
      {creating === "cliente" && (
        <CustomerCreateDialog
          initialName={current.cliente || ""}
          onClose={() => setCreating(null)}
          onCreated={(row) => {
            setRows((prev) => [
              row,
              ...prev.filter((item) => item.id !== row.id),
            ]);
            chooseCustomer(row);
            setCreating(null);
          }}
        />
      )}
      {creating === "contacto" && (
        <ContactCreateDialog
          customer={selectedCustomer}
          onClose={() => setCreating(null)}
          onCreated={(contact, customer) => {
            if (customer) {
              setRows((prev) => [
                customer,
                ...prev.filter((item) => item.id !== customer.id),
              ]);
            }
            onUpdate({ contactSnapshot: contact, atencion: contact.name });
            setCreating(null);
          }}
        />
      )}
    </>
  );
}
