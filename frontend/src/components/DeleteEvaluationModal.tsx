import React, { useEffect, useRef, useState } from "react";
import { AlertTriangle, Trash2, X } from "lucide-react";
import { DialogFrame } from "./DialogFrame";
import type { Evaluation } from "../types/hpi";
import {
  reportListStatus,
  type ReportIdentity,
} from "../services/reportIdentity";
import { normalizeOt } from "../utils/hpiRules";
import { getStatusClass } from "./EvaluationsTable";

export interface DeleteEvaluationTarget {
  evaluation: Evaluation;
  identity: ReportIdentity;
  revision: number;
}

interface DeleteEvaluationModalProps {
  isOpen: boolean;
  target: DeleteEvaluationTarget | null;
  onClose: () => void;
  onConfirm: (target: DeleteEvaluationTarget) => Promise<void>;
}

interface DeliverySummary {
  id: string;
  expiresAt: string;
  revokedAt: string | null;
}

export const DeleteEvaluationModal: React.FC<DeleteEvaluationModalProps> = ({
  isOpen,
  target,
  onClose,
  onConfirm,
}) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [activeLinks, setActiveLinks] = useState<number>(0);
  const [checkingLinks, setCheckingLinks] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const submittingRef = useRef(false);

  const reportId = target?.evaluation.id;
  const persisted = !!(
    target &&
    (target.identity.persisted ||
      target.evaluation.documentCode ||
      (target.evaluation.savedRevision || 0) > 0)
  );
  const revision = target?.revision || 0;

  useEffect(() => {
    if (!isOpen || !target) return;
    setError("");
    setBusy(false);
    submittingRef.current = false;
    const raf = requestAnimationFrame(() => cancelRef.current?.focus());
    return () => cancelAnimationFrame(raf);
  }, [isOpen, reportId]);

  useEffect(() => {
    if (!isOpen || !reportId || !persisted || revision < 1) {
      setActiveLinks(0);
      setCheckingLinks(false);
      return;
    }
    let active = true;
    const controller = new AbortController();
    setCheckingLinks(true);
    fetch(
      `/api/local/saved-evaluations/${encodeURIComponent(reportId)}/deliveries`,
      {
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]),
      },
    )
      .then((res) => (res.ok ? res.json() : []))
      .then((rows: DeliverySummary[]) => {
        if (!active || !Array.isArray(rows)) return;
        const now = Date.now();
        const count = rows.filter(
          (d) => !d.revokedAt && Date.parse(d.expiresAt) > now,
        ).length;
        setActiveLinks(count);
      })
      .catch(() => {
        if (active) setActiveLinks(0);
      })
      .finally(() => {
        if (active) setCheckingLinks(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [isOpen, reportId, persisted, revision]);

  if (!isOpen || !target) return null;

  const { evaluation, identity } = target;
  const listStatus = reportListStatus(evaluation, identity);
  const isFinalizado = listStatus === "Finalizado";
  const showElevatedWarning = isFinalizado || activeLinks > 0;
  const displayVersion =
    persisted && revision > 0
      ? (isFinalizado ? `Rev. ${String(revision).padStart(2, "0")}` : "Borrador")
      : "Local sin guardar";

  const handleClose = () => {
    if (busy || submittingRef.current) return;
    onClose();
  };

  const handleConfirm = async () => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setBusy(true);
    setError("");
    try {
      await onConfirm(target);
    } catch (e) {
      setError((e as Error).message || "No se pudo eliminar el informe.");
      submittingRef.current = false;
      setBusy(false);
    }
  };

  return (
    <DialogFrame label="Eliminar informe" onClose={handleClose}>
      <div
        className="modal-content delete-evaluation-modal"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: "500px" }}
      >
        {/* Cabecera */}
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
                background: "#fee2e2",
                color: "#dc2626",
                padding: "9px",
                borderRadius: "50%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <Trash2 size={20} />
            </div>
            <div>
              <h3
                style={{
                  margin: 0,
                  fontSize: "15px",
                  color: "#0f172a",
                  fontWeight: 700,
                }}
              >
                Eliminar informe
              </h3>
              <small style={{ color: "#64748b", fontSize: "12px" }}>
                Confirma antes de retirar esta evaluación
              </small>
            </div>
          </div>
          <button
            type="button"
            className="outline"
            disabled={busy}
            onClick={handleClose}
            aria-label="Cerrar modal"
            title="Cerrar"
            style={{
              padding: "4px 6px",
              border: "none",
              background: "transparent",
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Ficha resumen del informe */}
        <div
          style={{
            background: "#f8fafc",
            border: "1px solid #e2e8f0",
            borderRadius: "8px",
            padding: "12px 14px",
            marginBottom: "14px",
            display: "grid",
            gap: "6px",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "8px",
            }}
          >
            <span
              style={{ fontWeight: 700, fontSize: "14px", color: "#0f172a" }}
            >
              {identity.primary}
              {evaluation.ot
                ? ` · OT ${normalizeOt(evaluation.ot)}`
                : " · Sin OT"}
            </span>
            <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
              <span
                style={{
                  fontSize: "11px",
                  background: "#e2e8f0",
                  color: "#334155",
                  padding: "2px 7px",
                  borderRadius: "4px",
                  fontWeight: 600,
                }}
              >
                {displayVersion}
              </span>
              <span
                className={`status ${
                  isFinalizado
                    ? "status-approved"
                    : getStatusClass(evaluation.estado)
                }`}
              >
                {listStatus}
              </span>
            </div>
          </div>
          <div style={{ fontSize: "12px", color: "#475569" }}>
            <strong>Cliente:</strong>{" "}
            {evaluation.cliente || "Sin cliente asignado"} ·{" "}
            <strong>Equipo:</strong>{" "}
            {evaluation.tipoCilindro ||
              evaluation.descripcion ||
              "Cilindro simple"}
          </div>
        </div>

        {/* Advertencia destacada para Finalizado o compartido */}
        {showElevatedWarning && (
          <div
            role="status"
            style={{
              background: "#fef2f2",
              border: "1px solid #fecaca",
              borderRadius: "8px",
              padding: "12px 14px",
              marginBottom: "14px",
              color: "#991b1b",
              fontSize: "13px",
              lineHeight: 1.5,
              display: "flex",
              alignItems: "flex-start",
              gap: "10px",
            }}
          >
            <AlertTriangle
              size={18}
              style={{ color: "#dc2626", flexShrink: 0, marginTop: "2px" }}
            />
            <div>
              <strong style={{ display: "block", marginBottom: "2px" }}>
                {isFinalizado && activeLinks > 0
                  ? "Informe finalizado con enlace compartido activo"
                  : isFinalizado
                    ? "Informe finalizado"
                    : "Informe compartido con cliente"}
              </strong>
              <span>
                {isFinalizado && "Este informe ya estaba finalizado. "}
                {activeLinks > 0
                  ? `Tiene ${activeLinks} ${
                      activeLinks === 1
                        ? "enlace de cliente activo"
                        : "enlaces de cliente activos"
                    } que ${
                      activeLinks === 1
                        ? "quedará revocado"
                        : "quedarán revocados"
                    } automáticamente al confirmar.`
                  : "Cualquier enlace compartido vigente para el cliente dejará de estar disponible automáticamente."}
              </span>
            </div>
          </div>
        )}

        {/* Alcance de la eliminación */}
        <p
          style={{
            margin: "0 0 14px",
            fontSize: "13px",
            lineHeight: 1.55,
            color: "#475569",
          }}
        >
          {persisted
            ? "El informe se retirará del listado de Evaluaciones, Resumen e Informes guardados, y también se eliminará la copia local de este navegador."
            : "Este borrador solo existe en este navegador. Al confirmar se eliminará de forma permanente y no podrá recuperarse."}
        </p>

        {persisted && checkingLinks && (
          <p style={{ margin: "0 0 12px", fontSize: "12px", color: "#64748b" }}>
            Verificando enlaces compartidos vigentes…
          </p>
        )}

        {error && (
          <p
            role="alert"
            className="saved-report-error"
            style={{ margin: "0 0 14px", fontSize: "13px" }}
          >
            {error}
          </p>
        )}

        {/* Botones de confirmación */}
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: "10px",
            marginTop: "6px",
          }}
        >
          <button
            ref={cancelRef}
            type="button"
            className="outline"
            disabled={busy}
            onClick={handleClose}
          >
            Cancelar
          </button>
          <button
            type="button"
            className="danger-btn"
            disabled={busy}
            onClick={() => void handleConfirm()}
          >
            <Trash2 size={14} />
            {busy ? "Eliminando…" : "Eliminar informe"}
          </button>
        </div>
      </div>
    </DialogFrame>
  );
};
