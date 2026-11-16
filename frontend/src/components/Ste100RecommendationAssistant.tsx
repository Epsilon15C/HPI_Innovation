import React, { useState, useMemo } from "react";
import {
  getPartsForComponent,
  TechnicalAction,
  ComponentPartDefinition,
} from "../../../shared/ste100-recommendations";
import {
  Wrench,
  CheckCircle2,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Plus,
  Check,
} from "lucide-react";

interface Ste100RecommendationAssistantProps {
  componentType: string;
  value: string;
  onChange: (newValue: string) => void;
  disabled?: boolean;
}

const ACTION_LABELS: Record<
  TechnicalAction,
  { label: string; badge: string; color: string; bg: string; border: string }
> = {
  reutilizar: {
    label: "Reutilizar (Bueno)",
    badge: "Reutilizar",
    color: "#15803d",
    bg: "#f0fdf4",
    border: "#86efac",
  },
  reparar: {
    label: "Reparar",
    badge: "Reparar",
    color: "#b45309",
    bg: "#fffbeb",
    border: "#fde68a",
  },
  reemplazar: {
    label: "Reemplazar",
    badge: "Reemplazar",
    color: "#b91c1c",
    bg: "#fef2f2",
    border: "#fca5a5",
  },
};

export const Ste100RecommendationAssistant: React.FC<
  Ste100RecommendationAssistantProps
> = ({ componentType, value, onChange, disabled = false }) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(true);
  // Track selected action per part id: { [partId]: 'reutilizar' | 'reparar' | 'reemplazar' }
  const [selectedActions, setSelectedActions] = useState<
    Record<string, TechnicalAction>
  >({});

  const parts = useMemo(() => {
    return getPartsForComponent(componentType);
  }, [componentType]);

  if (!parts || parts.length === 0) {
    return null;
  }

  const handleSelectAction = (partId: string, action: TechnicalAction) => {
    setSelectedActions((prev) => {
      if (prev[partId] === action) {
        // Toggle off if clicked again
        const copy = { ...prev };
        delete copy[partId];
        return copy;
      }
      return {
        ...prev,
        [partId]: action,
      };
    });
  };

  const handleClearAll = () => {
    setSelectedActions({});
  };

  const isTextIncluded = (text: string): boolean => {
    if (!value) return false;
    const normalizedVal = value.toLowerCase().replace(/\s+/g, " ");
    const normalizedTarget = text.toLowerCase().trim().replace(/\s+/g, " ");
    return normalizedVal.includes(normalizedTarget);
  };

  const handleAppendRecommendation = (recText: string) => {
    const trimmedRec = recText.trim();
    if (!trimmedRec) return;

    if (!value || !value.trim()) {
      onChange(trimmedRec);
      return;
    }

    // Check if already in value
    if (isTextIncluded(trimmedRec)) {
      return;
    }

    // Append as a new line
    const updated = `${value.trim()}\n${trimmedRec}`;
    onChange(updated);
  };

  const handleRemoveRecommendation = (recText: string) => {
    const trimmedRec = recText.trim();
    if (!value || !trimmedRec) return;

    // Split lines and filter out lines containing this recommendation
    const lines = value.split("\n");
    const remaining = lines.filter(
      (l) => !l.toLowerCase().includes(trimmedRec.toLowerCase()),
    );
    onChange(remaining.join("\n").trim());
  };

  return (
    <div
      style={{
        marginTop: "10px",
        marginBottom: "10px",
        border: "1px solid #bae6fd",
        background: "#f0f9ff",
        borderRadius: "8px",
        padding: "12px 14px",
        fontSize: "13px",
      }}
    >
      {/* Header bar */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          cursor: "pointer",
          userSelect: "none",
        }}
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <Wrench size={16} color="#0284c7" />
          <span style={{ fontWeight: 700, color: "#0369a1", fontSize: "13px" }}>
            Árbol de recomendaciones por partes
          </span>
          <span
            style={{
              fontSize: "11px",
              background: "#e0f2fe",
              color: "#0369a1",
              padding: "1px 7px",
              borderRadius: "10px",
              fontWeight: 600,
            }}
          >
            {parts.length} partes anatómicas
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          {Object.keys(selectedActions).length > 0 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleClearAll();
              }}
              style={{
                fontSize: "11px",
                padding: "2px 8px",
                background: "transparent",
                color: "#64748b",
                border: "1px solid #cbd5e1",
                borderRadius: "4px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "4px",
              }}
              title="Restablecer filtros de partes"
            >
              <RotateCcw size={12} />
              Limpiar opciones
            </button>
          )}
          <button
            type="button"
            style={{
              background: "transparent",
              border: "none",
              cursor: "pointer",
              color: "#0369a1",
              padding: "2px",
            }}
            aria-label={
              isExpanded ? "Contraer asistente" : "Expandir asistente"
            }
          >
            {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        </div>
      </div>

      {isExpanded && (
        <div style={{ marginTop: "10px" }}>
          <p
            style={{
              fontSize: "12px",
              color: "#475569",
              margin: "0 0 10px 0",
              lineHeight: 1.4,
            }}
          >
            Selecciona el criterio para cada parte técnica según la evaluación y
            acuerdos con el cliente. Haz clic en una recomendación normalizada
            para insertarla.
          </p>

          <div
            style={{ display: "flex", flexDirection: "column", gap: "10px" }}
          >
            {parts.map((part: ComponentPartDefinition) => {
              const activeAction = selectedActions[part.id];
              const availableRecommendations = activeAction
                ? part.actions[activeAction] || []
                : [];

              return (
                <div
                  key={part.id}
                  style={{
                    background: "#ffffff",
                    border: "1px solid #e2e8f0",
                    borderRadius: "6px",
                    padding: "8px 10px",
                  }}
                >
                  {/* Part name + 3 action buttons */}
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "8px",
                    }}
                  >
                    <span
                      style={{
                        fontWeight: 600,
                        color: "#1e293b",
                        fontSize: "13px",
                      }}
                    >
                      {part.name}
                    </span>

                    <div style={{ display: "flex", gap: "6px" }}>
                      {(
                        [
                          "reutilizar",
                          "reparar",
                          "reemplazar",
                        ] as TechnicalAction[]
                      ).map((action) => {
                        const isSelected = activeAction === action;
                        const cfg = ACTION_LABELS[action];
                        return (
                          <button
                            key={action}
                            type="button"
                            disabled={disabled}
                            onClick={() => handleSelectAction(part.id, action)}
                            style={{
                              fontSize: "11px",
                              fontWeight: isSelected ? 700 : 500,
                              padding: "3px 10px",
                              borderRadius: "4px",
                              border: `1px solid ${isSelected ? cfg.border : "#e2e8f0"}`,
                              background: isSelected ? cfg.bg : "#f8fafc",
                              color: isSelected ? cfg.color : "#64748b",
                              cursor: disabled ? "not-allowed" : "pointer",
                              display: "flex",
                              alignItems: "center",
                              gap: "4px",
                              transition: "all 0.15s ease",
                            }}
                          >
                            {isSelected && (
                              <Check size={12} color={cfg.color} />
                            )}
                            {cfg.badge}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Recommendations list when an action is active */}
                  {activeAction && (
                    <div
                      style={{
                        marginTop: "8px",
                        paddingTop: "8px",
                        borderTop: "1px dashed #e2e8f0",
                        display: "flex",
                        flexDirection: "column",
                        gap: "6px",
                      }}
                    >
                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: 600,
                          color: "#64748b",
                        }}
                      >
                        Recomendaciones para {part.name} (
                        {ACTION_LABELS[activeAction].badge}):
                      </span>

                      {availableRecommendations.length === 0 ? (
                        <span
                          style={{
                            fontSize: "11px",
                            color: "#94a3b8",
                            fontStyle: "italic",
                          }}
                        >
                          Sin sugerencias predefinidas para esta opción.
                        </span>
                      ) : (
                        availableRecommendations.map((recText, idx) => {
                          const included = isTextIncluded(recText);
                          const wordCount = recText.trim().split(/\s+/).length;

                          return (
                            <div
                              key={idx}
                              style={{
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                background: included ? "#f0fdf4" : "#f8fafc",
                                border: `1px solid ${included ? "#bbf7d0" : "#e2e8f0"}`,
                                borderRadius: "4px",
                                padding: "6px 8px",
                                gap: "8px",
                              }}
                            >
                              <div
                                style={{
                                  display: "flex",
                                  flexDirection: "column",
                                  gap: "2px",
                                }}
                              >
                                <span
                                  style={{
                                    fontSize: "12px",
                                    color: included ? "#166534" : "#1e293b",
                                    fontWeight: included ? 600 : 400,
                                  }}
                                >
                                  {recText}
                                </span>
                                <span
                                  style={{ fontSize: "10px", color: "#94a3b8" }}
                                >
                                  {wordCount} palabras · Verbo:{" "}
                                  {recText.split(" ")[0]}
                                </span>
                              </div>

                              <button
                                type="button"
                                disabled={disabled}
                                onClick={() => {
                                  if (included) {
                                    handleRemoveRecommendation(recText);
                                  } else {
                                    handleAppendRecommendation(recText);
                                  }
                                }}
                                style={{
                                  fontSize: "11px",
                                  fontWeight: 600,
                                  padding: "3px 8px",
                                  borderRadius: "4px",
                                  border: included
                                    ? "1px solid #86efac"
                                    : "1px solid #0284c7",
                                  background: included ? "#dcfce7" : "#0284c7",
                                  color: included ? "#15803d" : "#ffffff",
                                  cursor: disabled ? "not-allowed" : "pointer",
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "4px",
                                  whiteSpace: "nowrap",
                                  flexShrink: 0,
                                }}
                              >
                                {included ? (
                                  <>
                                    <CheckCircle2 size={12} />
                                    Insertado
                                  </>
                                ) : (
                                  <>
                                    <Plus size={12} />
                                    Insertar
                                  </>
                                )}
                              </button>
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
