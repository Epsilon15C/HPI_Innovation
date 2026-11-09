import { useEffect, useRef, useState } from "react";
import type { Evaluation } from "../types/hpi";
import type { Customer } from "../../../shared/customer";
import { listCustomers } from "../services/customers";
import {
  CustomerCreateDialog,
  ContactCreateDialog,
} from "./ReferenceCreateDialogs";
import { ChevronDown, Plus, UserPlus } from "lucide-react";

export function CustomerContactField({
  current,
  onUpdate,
}: {
  current: Evaluation;
  onUpdate: (patch: Partial<Evaluation>) => void;
}) {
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
        /* Silently fallback to manual entry */
      });
    return () => {
      alive = false;
    };
  }, []);

  // Close dropdown on outside click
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
    const matched = rows.find(
      (r) => r.data.name.trim().toLowerCase() === val.trim().toLowerCase(),
    );
    if (matched) {
      chooseCustomer(matched);
    } else {
      onUpdate({
        cliente: val,
        customerId: undefined,
        customerSnapshot: undefined,
      });
    }
  };

  const contacts = selectedCustomer?.data.contacts || [];
  const filledCustomer = Boolean(current.cliente?.trim());
  const customerState = filledCustomer ? "green" : "red";
  const filledContact = Boolean(current.atencion?.trim());
  const contactState = filledContact ? "green" : "yellow";

  return (
    <>
      {/* 1. Cliente / Razón social (ancho completo) */}
      <div
        ref={containerRef}
        className={`field field-${customerState} field-wide`}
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
            Cliente / Razón social
            <small className="field-state">
              {filledCustomer ? "✓" : "Obligatorio"}
            </small>
          </span>
          <button
            type="button"
            className="text-link"
            style={{
              fontSize: "11px",
              display: "inline-flex",
              alignItems: "center",
              gap: "4px",
              border: "none",
              background: "transparent",
              color: "#0284c7",
              cursor: "pointer",
              padding: "0 4px",
              fontWeight: 600,
            }}
            onClick={() => setCreating("cliente")}
          >
            <Plus size={13} /> Agregar nuevo cliente
          </button>
        </div>

        <div style={{ display: "flex", position: "relative", width: "100%" }}>
          <input
            value={current.cliente || ""}
            placeholder="Nombre de la empresa o selecciona de la lista…"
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

        {/* Menú desplegable flotante de clientes */}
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
                padding: "6px 10px",
                fontSize: "11px",
                fontWeight: 700,
                color: "#64748b",
                background: "#f8fafc",
                borderBottom: "1px solid #e2e8f0",
              }}
            >
              Clientes registrados ({rows.length})
            </div>
            {rows.map((c) => {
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
                    <small style={{ color: "#64748b", fontSize: "10px" }}>
                      RUC: {c.data.ruc}
                    </small>
                  )}
                </button>
              );
            })}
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
                  fontSize: "11px",
                  padding: "6px",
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
                <Plus size={14} /> + Registrar nuevo cliente
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 2. Contacto */}
      <div className={`field field-${contactState}`}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span>
            Contacto
            <small className="field-state">
              {filledContact ? "✓" : "Opcional"}
            </small>
          </span>
          <button
            type="button"
            className="text-link"
            style={{
              fontSize: "11px",
              display: "inline-flex",
              alignItems: "center",
              gap: "4px",
              border: "none",
              background: "transparent",
              color: "#0284c7",
              cursor: "pointer",
              padding: "0 4px",
              fontWeight: 600,
            }}
            onClick={() => setCreating("contacto")}
          >
            <UserPlus size={13} /> Contacto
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

      {/* Diálogos modales */}
      {creating === "cliente" && (
        <CustomerCreateDialog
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
