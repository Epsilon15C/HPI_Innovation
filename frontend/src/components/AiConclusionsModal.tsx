import React, { useEffect, useState } from "react";
import { DialogFrame } from "./DialogFrame";
import {
  Sparkles,
  RefreshCw,
  X,
  Check,
  Wrench,
  FileCheck2,
  AlertCircle,
  Info,
} from "lucide-react";
import type { Evaluation } from "../types/hpi";

interface AiConclusionsModalProps {
  current: Evaluation;
  onClose: () => void;
  onApply: (patch: { trabajos: string[]; conclusiones: string[] }) => void;
}

export const AiConclusionsModal: React.FC<AiConclusionsModalProps> = ({
  current,
  onClose,
  onApply,
}) => {
  const [loading, setLoading] = useState(false);
  const [configured, setConfigured] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<"replace" | "append">("replace");

  const [maquinadosText, setMaquinadosText] = useState("");
  const [conclusionesText, setConclusionesText] = useState("");

  const comps = current.componentesEvaluados || [];

  const handleGenerate = async () => {
    if (comps.length === 0) {
      setError("No hay componentes evaluados en el informe para analizar.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const payload = {
        componentes: comps.map((c) => ({
          tipo: c.tipo,
          posicion: c.posicion,
          comentario: c.comentario || "",
          recomendacion: c.recomendacion || "",
        })),
      };

      const res = await fetch("/api/local/generate-conclusions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || `Error ${res.status} al procesar`);
      }

      const data = await res.json();
      setConfigured(data.configured ?? true);

      const maqLines: string[] = Array.isArray(data.maquinados)
        ? data.maquinados
        : [];
      const conLines: string[] = Array.isArray(data.conclusiones)
        ? data.conclusiones
        : [];

      setMaquinadosText(maqLines.join("\n"));
      setConclusionesText(conLines.join("\n"));
    } catch (err: any) {
      setError(err?.message || "Error al conectar con el servicio de IA");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void handleGenerate();
  }, []);

  const handleApply = () => {
    const newMaquinados = maquinadosText
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    const newConclusiones = conclusionesText
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);

    let finalTrabajos = newMaquinados;
    let finalConclusiones = newConclusiones;

    if (mode === "append") {
      const existingTrabajos = current.trabajos || [];
      const existingConclusiones = current.conclusiones || [];

      // Evitar duplicados exactos
      const mergedTrabajos = [...existingTrabajos];
      newMaquinados.forEach((m) => {
        if (!mergedTrabajos.includes(m)) mergedTrabajos.push(m);
      });

      const mergedConclusiones = [...existingConclusiones];
      newConclusiones.forEach((c) => {
        if (!mergedConclusiones.includes(c)) mergedConclusiones.push(c);
      });

      finalTrabajos = mergedTrabajos;
      finalConclusiones = mergedConclusiones;
    }

    onApply({
      trabajos: finalTrabajos,
      conclusiones: finalConclusiones,
    });
    onClose();
  };

  return (
    <DialogFrame
      label="Redacción asistida de Maquinados y Conclusiones"
      onClose={onClose}
    >
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: "880px",
          width: "92vw",
          height: "85vh",
          maxHeight: "85vh",
          display: "flex",
          flexDirection: "column",
          padding: "20px 24px",
          borderRadius: "14px",
          background: "#ffffff",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
          overflow: "hidden",
        }}
      >
        {/* Cabecera */}
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            marginBottom: "12px",
            flexShrink: 0,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                width: "42px",
                height: "42px",
                borderRadius: "10px",
                background: "linear-gradient(135deg, #0284c7 0%, #0369a1 100%)",
                color: "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <Sparkles size={22} />
            </div>
            <div>
              <h3
                style={{
                  margin: "0 0 2px 0",
                  fontSize: "17px",
                  fontWeight: 700,
                  color: "#0f172a",
                }}
              >
                Redacción asistida con IA · Maquinados y Conclusiones
              </h3>
              <p style={{ margin: 0, fontSize: "12px", color: "#64748b" }}>
                Filtra los trabajos mecánicos para la Sección 8 y redacta
                conclusiones diagnósticas lógicas para la Sección 9 bajo el
                estándar ASD-STE100.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: "transparent",
              border: "none",
              cursor: "pointer",
              color: "#94a3b8",
              padding: "4px",
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Estado y Avisos */}
        {!configured && (
          <div
            style={{
              padding: "8px 12px",
              background: "#fffbeb",
              border: "1px solid #fde68a",
              borderRadius: "6px",
              color: "#92400e",
              fontSize: "12px",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              marginBottom: "10px",
              flexShrink: 0,
            }}
          >
            <Info size={15} color="#b45309" />
            <span>
              Operando con reglas heurísticas locales. Para activar la redacción
              con Gemini, asegúrate de configurar <code>GEMINI_API_KEY</code> en
              tu archivo <code>.env</code>.
            </span>
          </div>
        )}

        {error && (
          <div
            style={{
              padding: "8px 12px",
              background: "#fee2e2",
              border: "1px solid #fca5a5",
              borderRadius: "6px",
              color: "#b91c1c",
              fontSize: "12px",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              marginBottom: "10px",
              flexShrink: 0,
            }}
          >
            <AlertCircle size={15} />
            <span>{error}</span>
          </div>
        )}

        {/* Contenido principal con Scroll */}
        <div
          style={{
            flex: "1 1 0",
            minHeight: 0,
            overflowY: "auto",
            display: "flex",
            flexDirection: "column",
            gap: "14px",
            paddingRight: "4px",
          }}
        >
          {loading ? (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                height: "260px",
                gap: "12px",
                color: "#0369a1",
              }}
            >
              <RefreshCw size={28} className="spin" />
              <div style={{ fontSize: "14px", fontWeight: 600 }}>
                Analizando recomendaciones y redactando conclusiones con IA...
              </div>
              <div style={{ fontSize: "12px", color: "#64748b" }}>
                Aplicando reglas sintácticas del estándar ASD-STE100
              </div>
            </div>
          ) : (
            <>
              {/* Bloque 8: Maquinados */}
              <div
                style={{
                  border: "1px solid #e2e8f0",
                  borderRadius: "8px",
                  padding: "14px",
                  background: "#f8fafc",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: "8px",
                  }}
                >
                  <label
                    style={{
                      fontSize: "13px",
                      fontWeight: 700,
                      color: "#0f172a",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <Wrench size={15} color="#0284c7" />
                    8. Maquinados y recuperaciones (Recomendaciones de taller)
                  </label>
                  <span
                    style={{
                      fontSize: "11px",
                      color: "#0284c7",
                      fontWeight: 600,
                    }}
                  >
                    ✓ Clasificadas tal cual · Sin reescribir
                  </span>
                </div>
                <textarea
                  rows={5}
                  value={maquinadosText}
                  onChange={(e) => setMaquinadosText(e.target.value)}
                  placeholder="Recomendaciones de taller seleccionadas tal cual fueron redactadas por el evaluador..."
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "12.5px",
                    lineHeight: "1.5",
                    fontFamily: "inherit",
                    background: "#ffffff",
                    boxSizing: "border-box",
                    resize: "vertical",
                  }}
                />
              </div>

              {/* Bloque 9: Conclusiones ASD-STE100 */}
              <div
                style={{
                  border: "1px solid #e2e8f0",
                  borderRadius: "8px",
                  padding: "14px",
                  background: "#f8fafc",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: "8px",
                  }}
                >
                  <label
                    style={{
                      fontSize: "13px",
                      fontWeight: 700,
                      color: "#0f172a",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <FileCheck2 size={15} color="#166534" />
                    9. Conclusiones técnicas
                  </label>
                  <span
                    style={{
                      fontSize: "11px",
                      color: "#166534",
                      fontWeight: 600,
                    }}
                  >
                    ✓ Breves y factuales · Sin suposiciones
                  </span>
                </div>
                <textarea
                  rows={6}
                  value={conclusionesText}
                  onChange={(e) => setConclusionesText(e.target.value)}
                  placeholder="Ej: La camisa presenta rayaduras interiores y corrosión en cara de contacto.&#10;El ojo posterior registra desgaste y corrosión severa.&#10;Los sellos presentan degradación y pérdida de elasticidad.&#10;Ejecutar los maquinados y trabajos mecánicos indicados para restablecer las tolerancias operativas del cilindro.&#10;Reemplazar la totalidad de los elementos sellantes y piezas de desgaste para asegurar la estanqueidad hidráulica."
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "12.5px",
                    lineHeight: "1.5",
                    fontFamily: "inherit",
                    background: "#ffffff",
                    boxSizing: "border-box",
                    resize: "vertical",
                  }}
                />
              </div>
            </>
          )}
        </div>

        {/* Pie del modal */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginTop: "12px",
            paddingTop: "12px",
            borderTop: "1px solid #e2e8f0",
            flexShrink: 0,
            flexWrap: "wrap",
            gap: "10px",
          }}
        >
          {/* Opción de Modo */}
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <span
              style={{ fontSize: "11.5px", fontWeight: 600, color: "#475569" }}
            >
              Modo de aplicación:
            </span>
            <label
              style={{
                fontSize: "11.5px",
                color: "#334155",
                display: "flex",
                alignItems: "center",
                gap: "4px",
                cursor: "pointer",
              }}
            >
              <input
                type="radio"
                name="applyMode"
                value="replace"
                checked={mode === "replace"}
                onChange={() => setMode("replace")}
              />
              Reemplazar secciones
            </label>
            <label
              style={{
                fontSize: "11.5px",
                color: "#334155",
                display: "flex",
                alignItems: "center",
                gap: "4px",
                cursor: "pointer",
              }}
            >
              <input
                type="radio"
                name="applyMode"
                value="append"
                checked={mode === "append"}
                onChange={() => setMode("append")}
              />
              Añadir a lo existente
            </label>
          </div>

          {/* Botones de acción */}
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <button
              type="button"
              className="outline"
              onClick={handleGenerate}
              disabled={loading}
              style={{
                padding: "7px 12px",
                fontSize: "12px",
                display: "flex",
                alignItems: "center",
                gap: "6px",
                cursor: "pointer",
              }}
            >
              <RefreshCw size={13} className={loading ? "spin" : ""} />
              Regenerar
            </button>
            <button
              type="button"
              className="outline"
              onClick={onClose}
              disabled={loading}
              style={{
                padding: "7px 12px",
                fontSize: "12px",
                cursor: "pointer",
              }}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="primary"
              onClick={handleApply}
              disabled={loading || (!maquinadosText && !conclusionesText)}
              style={{
                background: "#0284c7",
                color: "#ffffff",
                border: "none",
                padding: "7px 16px",
                fontSize: "12px",
                fontWeight: 600,
                borderRadius: "6px",
                cursor:
                  loading || (!maquinadosText && !conclusionesText)
                    ? "not-allowed"
                    : "pointer",
                display: "flex",
                alignItems: "center",
                gap: "6px",
                boxShadow: "0 1px 3px rgba(2, 132, 199, 0.3)",
              }}
            >
              <Check size={14} /> Aplicar a secciones 8 y 9
            </button>
          </div>
        </div>
      </div>
    </DialogFrame>
  );
};
