import { DialogFrame } from "./DialogFrame";
import React from "react";
import { PlusCircle, X, FilePlus2, Calendar } from "lucide-react";

interface NewEvaluationModalProps {
  isOpen: boolean;
  nextCode?: string;
  isLoadingCode?: boolean;
  busy?: boolean;
  error?: string;
  onClose: () => void;
  onConfirm: () => void;
}

export const NewEvaluationModal: React.FC<NewEvaluationModalProps> = ({
  isOpen,
  nextCode,
  isLoadingCode,
  busy,
  error,
  onClose,
  onConfirm,
}) => {
  if (!isOpen) return null;

  const todayStr = new Date().toLocaleDateString("es-PE", {
    timeZone: "America/Lima",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

  const displayCode = isLoadingCode ? "Consultando…" : nextCode || "INF-...";

  return (
    <DialogFrame label="Nueva evaluación" onClose={onClose}>
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: "480px" }}
      >
        {/* Cabecera del modal */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            marginBottom: "14px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div
              style={{
                background: "#e0f2fe",
                color: "#0284c7",
                padding: "8px",
                borderRadius: "50%",
              }}
            >
              <FilePlus2 size={22} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: "15px", color: "#0f172a" }}>
                Iniciar Nueva Evaluación
              </h3>
              <small style={{ color: "#64748b" }}>
                Nuevo borrador de informe
              </small>
            </div>
          </div>
          <button
            type="button"
            className="outline"
            disabled={busy}
            onClick={onClose}
            style={{
              padding: "4px 6px",
              border: "none",
              background: "transparent",
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Tarjeta de previsualización del correlativo */}
        <div
          style={{
            background: "#f8fafc",
            border: "1px solid #e2e8f0",
            borderRadius: "8px",
            padding: "14px 16px",
            marginBottom: "16px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div>
            <div
              style={{
                fontSize: "11px",
                color: "#64748b",
                textTransform: "uppercase",
                fontWeight: 700,
              }}
            >
              IDENTIFICADOR DE EVALUACIÓN
            </div>
            <div
              style={{
                fontSize: "20px",
                fontWeight: 800,
                color: "#0284c7",
                marginTop: "2px",
              }}
            >
              {displayCode}
            </div>
          </div>
          <div
            style={{
              fontSize: "12px",
              color: "#64748b",
              display: "flex",
              alignItems: "center",
              gap: "5px",
            }}
          >
            <Calendar size={14} /> Fecha: {todayStr}
          </div>
        </div>

        {/* Mensaje informativo */}
        <div
          style={{
            background: "#eff6ff",
            border: "1px solid #bfdbfe",
            borderRadius: "8px",
            padding: "12px 14px",
            marginBottom: error ? "12px" : "20px",
            color: "#1e40af",
            fontSize: "13px",
            fontWeight: 600,
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <PlusCircle size={18} style={{ color: "#2563eb", flexShrink: 0 }} />
          <span>Se creará una nueva evaluación en estado de Borrador</span>
        </div>

        {error && (
          <div
            role="alert"
            className="alert error"
            style={{ marginBottom: "16px", fontSize: "13px" }}
          >
            {error}
          </div>
        )}

        {/* Botones de acción */}
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: "10px",
          }}
        >
          <button
            type="button"
            className="outline"
            disabled={busy}
            onClick={onClose}
            style={{ fontSize: "13px", padding: "8px 16px" }}
          >
            Cancelar
          </button>
          <button
            type="button"
            className="primary"
            disabled={busy || isLoadingCode}
            onClick={onConfirm}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              fontSize: "13px",
              padding: "8px 16px",
            }}
          >
            <FilePlus2 size={15} />
            {busy ? "Iniciando borrador…" : `Iniciar Borrador`}
          </button>
        </div>
      </div>
    </DialogFrame>
  );
};
