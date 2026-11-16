import { useId, useState } from "react";
import { X } from "lucide-react";
import type { Evaluation, EvaluationUpdate } from "../types/hpi";
import { cylinderFamily } from "../../../shared/cylinder-viewer";
import {
  assessDimensionReadings,
  dimensionGroups,
  isIntermediate,
  updateDimensionReading,
  type DimensionFamily,
} from "../../../shared/dimension-reference";
import { CylinderViewerButton } from "./CylinderViewerButton";
import { DimensionDiagram } from "./DimensionDiagram";
import { DimensionUnitField } from "./DimensionUnitField";
import "./dimensional-control.css";

const basePieces = ["Camisa", "Vástago", "Tapa principal", "Pistón"];

function formatFieldLabel(
  row: {
    key: string;
    name: string;
    symbol?: string;
    additional?: boolean;
  },
  piece?: string,
) {
  if (row.additional) return row.key + ":";
  if (piece === "Vástago" || piece === "vastago") {
    if (row.key === "B1" || row.key === "espiga" || row.name === "de sellado" || row.name === "espiga") {
      return "Diámetro de sellado:";
    }
    if (row.key === "C") {
      return "Ø Espiga (C):";
    }
  }
  if (piece === "Tapa principal" || piece === "tapa" || (piece && /tapa/i.test(piece))) {
    if (row.key === "B") {
      return "Ø Apoyo sello princ. (B):";
    }
    if (
      row.key === "luz_sellados" ||
      row.name.toLowerCase().includes("luz entre sellados")
    ) {
      return "Luz entre sellados de tapa/cilindro:";
    }
  }
  if (piece === "Pistón" || piece === "piston") {
    if (row.key === "B") {
      return "Ø Interior (B):";
    }
    if (
      row.key === "luz_sellados_piston" ||
      row.name.toLowerCase().includes("luz entre sellados")
    ) {
      return "Luz entre sellados de pistón/vástago:";
    }
  }
  if (piece === "Camisa" || piece === "camisa") {
    if (row.key === "B1" || row.key === "B") {
      return "Diámetro de sellado (B):";
    }
  }
  if (row.key === "I") {
    return "Long. caras int. de horquilla (I):";
  }
  if (
    row.key === "Sellado para tapa" ||
    row.name.toLowerCase().includes("sellado para tapa")
  ) {
    return "Ø de sellado para tapa:";
  }
  if (
    row.key === "Diámetro de sellado" ||
    (piece === "Cuerpo intermedio" && row.name === "de sellado")
  ) {
    return "Diámetro de sellado:";
  }
  if (
    row.key === "flexion" ||
    row.key === "flexion_1" ||
    row.key === "Flexión" ||
    row.name === "Flexión" ||
    row.name === "Flexión 1"
  ) {
    return "Flexión:";
  }
  if (
    row.key === "espesor_cr" ||
    row.key === "Espesor de Cr" ||
    row.name.toLowerCase().includes("espesor de cr") ||
    row.name.toLowerCase().includes("espesor de cromo")
  ) {
    return "Espesor de Cr:";
  }
  if (
    row.key.toLowerCase() === "dureza" ||
    row.name.toLowerCase() === "dureza"
  ) {
    return "Dureza:";
  }

  let name = row.name;
  name = name
    .replace(/^Longitud total\b/i, "Long. Total")
    .replace(/^Longitud\b/i, "Long.")
    .replace(/interior de ojo \/ horquilla/i, "Interior ojo u horquilla")
    .replace(/interior de cojinete \/ rótula/i, "Interior cojinete o rótula")
    .replace(/ancho de ojo \/ horquilla/i, "Ancho ojo u horquilla")
    .replace(/^interior\b/i, "Interior")
    .replace(/^exterior\b/i, "Exterior");
  name = name.charAt(0).toUpperCase() + name.slice(1);
  if (row.symbol === "Ø") {
    if (["A1", "A2", "A3", "A4", "C", "A"].includes(row.key)) {
      return `Ø ${name} ${row.key}:`;
    }
    return `Ø ${name} (${row.key}):`;
  }
  if (row.key.length <= 3) {
    return `${name} (${row.key}):`;
  }
  return `${name}:`;
}

function getPieceFamily(name: string): DimensionFamily {
  if (isIntermediate(name) || /cuerpo\s*intermedio/i.test(name)) return "intermedio";
  if (/tapa\s*de\s*cuerpo|sobre\s*tapa|sobretapa/i.test(name)) return "tapa";
  const fam = cylinderFamily(name);
  if (fam) return fam;
  if (/camisa|cilindro/i.test(name)) return "camisa";
  if (/v[aá]stago/i.test(name)) return "vastago";
  if (/tapa/i.test(name)) return "tapa";
  if (/pist[oó]n|émbolo/i.test(name)) return "piston";
  return "camisa";
}

function getDimensionalPieces(current: Evaluation): string[] {
  const components = current.componentesEvaluados || [];
  if (components.length === 0) {
    return basePieces;
  }

  const pieces: string[] = [];
  let cuerpoIdx = 0;
  let tapaCuerpoIdx = 0;

  for (const comp of components) {
    const tipo = (comp.tipo || "").trim().toLowerCase();
    const pos = (comp.posicion || "").trim();

    if (
      tipo.includes("sello") ||
      tipo.includes("repuesto") ||
      tipo.includes("accesorio") ||
      tipo.includes("perno")
    ) {
      continue;
    }

    if (tipo.includes("camisa") || tipo.includes("cilindro")) {
      if (!pieces.includes("Camisa")) {
        pieces.push("Camisa");
      }
    } else if (tipo.includes("cuerpo intermedio")) {
      cuerpoIdx++;
      const etapaMatch = pos.match(/\d+/);
      const etapaNum = etapaMatch ? etapaMatch[0] : cuerpoIdx.toString();
      const tabName = `Cuerpo intermedio ${cuerpoIdx} - Etapa ${etapaNum}`;
      if (!pieces.includes(tabName)) {
        pieces.push(tabName);
      }
    } else if (
      tipo.includes("tapa de cuerpo") ||
      tipo.includes("sobre tapa") ||
      tipo.includes("sobretapa")
    ) {
      tapaCuerpoIdx++;
      const etapaMatch = pos.match(/\d+/);
      const etapaNum = etapaMatch ? etapaMatch[0] : tapaCuerpoIdx.toString();
      const tabName = `Tapa de cuerpo ${tapaCuerpoIdx} - Etapa ${etapaNum}`;
      if (!pieces.includes(tabName)) {
        pieces.push(tabName);
      }
    } else if (tipo.includes("vástago") || tipo.includes("vastago")) {
      if (!pieces.includes("Vástago")) {
        pieces.push("Vástago");
      }
    } else if (
      tipo.includes("tapa principal") ||
      tipo === "tapa" ||
      tipo.includes("tapa delantera")
    ) {
      if (!pieces.includes("Tapa principal")) {
        pieces.push("Tapa principal");
      }
    } else if (
      tipo.includes("pistón") ||
      tipo.includes("piston") ||
      tipo.includes("émbolo") ||
      tipo.includes("embolo")
    ) {
      if (!pieces.includes("Pistón")) {
        pieces.push("Pistón");
      }
    }
  }

  // Ensure default base pieces are present if not already added
  for (const base of basePieces) {
    if (!pieces.includes(base)) {
      pieces.push(base);
    }
  }

  // Also include any keys in current.dimensiones that have saved readings
  if (current.dimensiones) {
    for (const key of Object.keys(current.dimensiones)) {
      if (
        !pieces.includes(key) &&
        current.dimensiones[key] &&
        typeof current.dimensiones[key] === "object" &&
        Object.keys(current.dimensiones[key]).length > 0
      ) {
        pieces.push(key);
      }
    }
  }

  return pieces;
}

export function DimensionalControl({
  current,
  onUpdate,
  onPieceChange,
}: {
  onPieceChange?: (name: string) => void;
  current: Evaluation;
  onUpdate: (changes: EvaluationUpdate) => void;
}) {
  const statusId = useId();
  const [selectedPiece, setPiece] = useState("Camisa"),
    [active, setActive] = useState("A1");
  const pieces = getDimensionalPieces(current),
    piece = pieces.includes(selectedPiece) ? selectedPiece : pieces[0] || "Camisa";
  const family = getPieceFamily(piece),
    rows = current.dimensiones?.[piece] || {},
    units = current.dimensionUnits?.[piece] || {},
    groups = dimensionGroups(family, rows, units),
    assessments = assessDimensionReadings(family, rows, units);
  const change = (key: string, value: string) => {
    const next = updateDimensionReading(rows, units, key, value);
    onUpdate({
      dimensiones: { ...current.dimensiones, [piece]: next.values },
      dimensionUnits: { ...current.dimensionUnits, [piece]: next.units },
    });
  };
  const select = (name: string) => {
    onPieceChange?.(name);
    setPiece(name);
    setActive(name.includes("Camisa") || name.includes("Vástago") ? "A1" : "A");
  };
  return (
    <div className="section form-section dimensional-control">
      <div className="dimension-heading">
        <h2>6. Control dimensional</h2>
        <CylinderViewerButton
          current={current}
          initialPiece={family === "intermedio" ? undefined : family}
          onUpdate={onUpdate}
        />
      </div>
      <div
        className="dimension-piece-tabs"
        role="tablist"
        aria-label="Pieza del control dimensional"
      >
        {pieces.map((name) => (
          <button
            type="button"
            key={name}
            role="tab"
            aria-selected={piece === name}
            onClick={() => select(name)}
          >
            {name}
            <small>
              {
                Object.values(current.dimensiones?.[name] || {}).filter((v) =>
                  v.trim(),
                ).length
              }{" "}
              lecturas
            </small>
          </button>
        ))}
      </div>
      <DimensionDiagram
        piece={piece}
        values={rows}
        units={units}
        selectedKey={active}
        onSelect={setActive}
      />
      <div className="dimension-groups">
        {groups.map((group) => (
          <section
            className="dimension-group"
            key={group.id}
            aria-label={group.title + " de " + piece}
          >
            <h3>{group.title}</h3>
            <div
              className="dimension-fields"
              style={{
                gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
              }}
            >
              {group.readings.map((row) => (
                <div
                  className={
                    "dimension-field" +
                    (active === row.key ? " dimension-field-active" : "")
                  }
                  data-status={assessments[row.key].status}
                  key={piece + row.key}
                >
                  <label
                    title={row.label}
                    className="dimension-field-label-wrap"
                  >
                    <span className="dimension-field-single-label">
                      {formatFieldLabel(row, piece)}
                    </span>
                    <div className="dimension-input-group">
                      <input
                        aria-label={piece + " " + row.key + " valor"}
                        aria-invalid={assessments[row.key]?.status === "invalid"}
                        aria-describedby={
                          assessments[row.key]?.message
                            ? statusId + row.key
                            : undefined
                        }
                        value={row.value}
                        placeholder={row.key.toLowerCase() === "dureza" ? "Ej: 55" : "0.00"}
                        onFocus={() => setActive(row.key)}
                        onChange={(event) =>
                          change(row.key, event.target.value)
                        }
                      />
                      <DimensionUnitField
                        invalid={assessments[row.key]?.unitInvalid}
                        describedBy={
                          assessments[row.key]?.message
                            ? statusId + row.key
                            : undefined
                        }
                        label={piece + " " + row.key + " unidad"}
                        value={
                          units[row.key] ||
                          (row.key.toLowerCase() === "dureza" ? "HRC" : "mm")
                        }
                        units={
                          row.key.toLowerCase() === "dureza"
                            ? ["HRC", "HB", "HV"]
                            : ["mm", "pulg"]
                        }
                        onFocus={() => setActive(row.key)}
                        onChange={(unit) =>
                          onUpdate({
                            dimensionUnits: {
                              ...current.dimensionUnits,
                              [piece]: { ...units, [row.key]: unit },
                            },
                          })
                        }
                      />
                      {row.additional && (
                        <button
                          type="button"
                          aria-label={"Quitar lectura " + row.key}
                          onClick={() => {
                            const values = { ...rows },
                              remainingUnits = { ...units };
                            delete values[row.key];
                            delete remainingUnits[row.key];
                            onUpdate({
                              dimensiones: {
                                ...current.dimensiones,
                                [piece]: values,
                              },
                              dimensionUnits: {
                                ...current.dimensionUnits,
                                [piece]: remainingUnits,
                              },
                            });
                          }}
                        >
                          <X size={13} />
                        </button>
                      )}
                    </div>
                  </label>
                  {assessments[row.key].message && (
                    <small
                      id={statusId + row.key}
                      className="dimension-capture-message"
                    >
                      {assessments[row.key].message}
                    </small>
                  )}
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
