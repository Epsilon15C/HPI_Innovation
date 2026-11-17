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
  type DimensionReading,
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

  if (
    piece &&
    (isIntermediate(piece) || /cuerpo\s*intermedio|intermedio/i.test(piece))
  ) {
    switch (row.key) {
      case "A":
        return "Ø Ext. cromado (A):";
      case "B":
        return "Ø Int. bruñido (B):";
      case "C":
        return "Long. de cromado (C):";
      case "D":
        return "Long. de bruñido (D):";
      case "E":
        return "Long. Total (E):";
      case "Diámetro de sellado":
      case "Pestaña apoyo sello principal":
        return "Pestaña apoyo sello principal:";
      case "Sellado para tapa":
        return "Ø de sellado para tapa:";
      case "Espesor de Cr":
      case "espesor_cr":
        return "Capa de cromo:";
      case "Flexión":
      case "flexion":
        return "Flexión:";
      case "Dureza":
      case "dureza":
        return "Dureza:";
    }
  }

  if (piece && /camisa|cilindro/i.test(piece)) {
    switch (row.key) {
      case "A1":
        return "Ø Int. de cilindro (A1):";
      case "A2":
        return "Ø Int. de cilindro (A2):";
      case "A3":
        return "Ø Int. de cilindro (A3):";
      case "A4":
        return "Ø Int. de cilindro (A4):";
      case "B1":
        return "Ø de sellado (B1):";
      case "B2":
        return "Ø de sellado (B2):";
      case "C":
        return "Ø Exterior (C):";
      case "D":
        return "Long. de bruñido (D):";
      case "E":
        return "Longitud Total (E):";
      case "F":
        return "Ø Interior de ojo u horquilla (F):";
      case "G":
        return "Ø Interior de cojinete o rotula (G):";
      case "H":
        return "Ancho ojo u horquilla (H):";
      case "I":
        return "Long. caras Int. de horquilla (I):";
      case "flexion":
        return "Flexión:";
    }
  }

  if (piece && /v[aá]stago/i.test(piece)) {
    switch (row.key) {
      case "A1":
        return "Ø de vástago (A1):";
      case "A2":
        return "Ø de vástago (A2):";
      case "A3":
        return "Ø de vástago (A3):";
      case "A4":
        return "Ø de vástago (A4):";
      case "B1":
        return "Ø de espiga (B1):";
      case "B2":
        return "Ø de espiga (B2):";
      case "C":
        return "Ø Espiga (C):";
      case "D":
        return "Long. de cromado (D):";
      case "E":
        return "Long. total (E):";
      case "F":
        return "Ø Interior de ojo u horquilla (F):";
      case "G":
        return "Ø Interior de cojinete o rotula (G):";
      case "H":
        return "Ancho ojo u horquilla (H):";
      case "I":
        return "Long. caras Int. de horquilla (I):";
      case "flexion":
        return "Flexión:";
      case "espesor_cr":
        return "Capa de cromo:";
      case "dureza":
        return "Dureza:";
    }
  }
  if (
    piece &&
    /tapa\s*posterior|tapa\s*trasera|tapa\s*de\s*fondo/i.test(piece)
  ) {
    switch (row.key) {
      case "A":
        return "Ø Exterior (A):";
      case "B":
        return "Ø Apoyo sello principal (B):";
      case "C":
        return "Ø de sellado (C):";
      case "D":
        return "Long. total (D):";
      case "luz_sellados":
        return "Luz entre sellados de tapa/cilindro:";
    }
  }
  if (
    piece &&
    (/sobre\s*[- ]?tapa|sobretapa|porta\s*[- ]?tapa|tapa\s*de\s*cuerpo/i.test(piece) ||
      /brida\s*roscada/i.test(piece))
  ) {
    switch (row.key) {
      case "A":
        return "Ø Exterior:";
      case "B":
        return "Ø Interior:";
      case "C":
        return "Ø de sellado:";
      case "D":
        return "Long. total:";
    }
  }
  if (
    piece &&
    (/tapa\s*principal/i.test(piece) ||
      piece === "Tapa principal" ||
      piece === "tapa" ||
      (/tapa/i.test(piece) &&
        !/sobre\s*[- ]?tapa|sobretapa|porta\s*[- ]?tapa|tapa\s*de\s*cuerpo|posterior|trasera|fondo|brida/i.test(
          piece,
        )))
  ) {
    switch (row.key) {
      case "A":
        return "Ø Exterior (A):";
      case "B":
        return "Ø Apoyo sello principal (B):";
      case "C":
        return "Ø de sellado (C):";
      case "D":
        return "Long. total (D):";
      case "luz_sellados":
        return "Luz entre sellados de tapa/cilindro:";
    }
  }
  if (
    piece &&
    (/pist[oó]n|émbolo/i.test(piece) ||
      piece === "Pistón" ||
      piece === "piston")
  ) {
    switch (row.key) {
      case "A":
        return "Ø Apoyo sello principal (A):";
      case "B":
        return "Ø Interior (B):";
      case "C":
        return "Ø de sellado (C):";
      case "D":
        return "Long. total (D):";
      case "luz_sellados_piston":
        return "Luz entre sellados de vástago/pistón:";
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
  if (/tapa\s*de\s*cuerpo|sobre\s*[- ]?tapa|sobretapa|porta\s*[- ]?tapa/i.test(name)) return "tapa";
  if (/tapa\s*posterior|tapa\s*trasera|tapa\s*de\s*fondo/i.test(name)) return "tapa";
  if (/brida\s*roscada/i.test(name)) return "tapa";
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
      tipo.includes("sobretapa") ||
      tipo.includes("sobre-tapa") ||
      tipo.includes("porta-tapa")
    ) {
      tapaCuerpoIdx++;
      const etapaMatch = tipo.match(/(\d+)/) || pos.match(/\d+/);
      const tabName = tipo.includes("tapa de cuerpo")
        ? `Tapa de cuerpo ${etapaMatch ? (etapaMatch[1] || etapaMatch[0]) : tapaCuerpoIdx} - Etapa ${etapaMatch ? (etapaMatch[1] || etapaMatch[0]) : tapaCuerpoIdx}`
        : etapaMatch
        ? `Sobre-tapa / Porta-Tapa ${etapaMatch[1] || etapaMatch[0]} - Etapa ${etapaMatch[1] || etapaMatch[0]}`
        : "Sobre-tapa / Porta-Tapa";
      if (!pieces.includes(tabName)) {
        pieces.push(tabName);
      }
    } else if (tipo.includes("vástago") || tipo.includes("vastago")) {
      if (!pieces.includes("Vástago")) {
        pieces.push("Vástago");
      }
    } else if (
      tipo.includes("tapa posterior") ||
      tipo.includes("tapa trasera") ||
      tipo.includes("tapa de fondo")
    ) {
      if (!pieces.includes("Tapa posterior")) {
        pieces.push("Tapa posterior");
      }
    } else if (
      tipo.includes("brida roscada") ||
      (tipo.includes("brida") && !tipo.includes("montaje"))
    ) {
      if (!pieces.includes("Brida roscada")) {
        pieces.push("Brida roscada");
      }
    } else if (
      tipo.includes("tapa principal") ||
      tipo === "tapa" ||
      tipo.includes("tapa delantera")
    ) {
      const etapaMatch = tipo.match(/tapa\s*principal\s*(\d+)/i) || pos.match(/\d+/);
      if (etapaMatch && tipo !== "tapa principal") {
        const etapaNum = etapaMatch[1] || etapaMatch[0];
        const tabName = `Tapa principal ${etapaNum} - Etapa ${etapaNum}`;
        if (!pieces.includes(tabName)) {
          pieces.push(tabName);
        }
      } else {
        if (!pieces.includes("Tapa principal")) {
          pieces.push("Tapa principal");
        }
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
    if (base === "Tapa principal" && pieces.some((p) => p.startsWith("Tapa principal "))) {
      continue;
    }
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

  const isCamisa =
    family === "camisa" &&
    (piece === "Camisa" ||
      piece.toLowerCase() === "camisa" ||
      piece.toLowerCase() === "cilindro" ||
      piece.toLowerCase() === "cilindro / camisa");

  const isVastago =
    family === "vastago" &&
    (piece === "Vástago" ||
      piece.toLowerCase() === "vastago" ||
      piece.toLowerCase() === "vástago");

  const lateralKeys = ["F", "G", "H", "I", "D", "E"];
  const bottomRow1Keys = ["A1", "A2", "A3", "A4"];
  const bottomRow2Keys = ["B1", "B2", "C", "flexion"];

  const lateralVastagoKeys = ["F", "G", "H", "I", "flexion", "espesor_cr"];
  const bottomVastagoRow1Keys = ["A1", "A2", "A3", "A4"];
  const bottomVastagoRow2Keys = ["B1", "B2", "C", "dureza"];
  const bottomVastagoRow3Keys = ["D", "E"];

  const allReadings = groups.flatMap((g) => g.readings);
  const readingsByKey = new Map(allReadings.map((r) => [r.key, r]));
  const handledCamisaKeys = new Set([
    ...lateralKeys,
    ...bottomRow1Keys,
    ...bottomRow2Keys,
  ]);
  const extraCamisaReadings = allReadings.filter(
    (r) => !handledCamisaKeys.has(r.key),
  );

  const handledVastagoKeys = new Set([
    ...lateralVastagoKeys,
    ...bottomVastagoRow1Keys,
    ...bottomVastagoRow2Keys,
    ...bottomVastagoRow3Keys,
  ]);
  const extraVastagoReadings = allReadings.filter(
    (r) => !handledVastagoKeys.has(r.key),
  );

  const isTapaPosterior =
    /tapa\s*posterior|tapa\s*trasera|tapa\s*de\s*fondo/i.test(piece);

  const isSobreTapa =
    /sobre\s*[- ]?tapa|sobretapa|porta\s*[- ]?tapa|tapa\s*de\s*cuerpo/i.test(piece);

  const isBridaRoscada =
    /brida\s*roscada/i.test(piece);

  const isTapaPrincipal =
    family === "tapa" &&
    !isSobreTapa &&
    !isTapaPosterior &&
    !isBridaRoscada;

  const tapaKeys = ["A", "B", "C", "D", "luz_sellados"];
  const handledTapaKeys = new Set(tapaKeys);
  const extraTapaReadings = allReadings.filter(
    (r) => !handledTapaKeys.has(r.key),
  );

  const tapaPosteriorKeys = ["A", "B", "C", "D", "luz_sellados"];
  const handledTapaPosteriorKeys = new Set(tapaPosteriorKeys);
  const extraTapaPosteriorReadings = allReadings.filter(
    (r) => !handledTapaPosteriorKeys.has(r.key),
  );

  const sobreTapaKeys = ["A", "B", "C", "D"];
  const handledSobreTapaKeys = new Set(sobreTapaKeys);
  const extraSobreTapaReadings = allReadings.filter(
    (r) => !handledSobreTapaKeys.has(r.key),
  );

  const bridaKeys = ["A", "B", "C", "D"];
  const handledBridaKeys = new Set(bridaKeys);
  const extraBridaReadings = allReadings.filter(
    (r) => !handledBridaKeys.has(r.key),
  );

  const isIntermedio =
    family === "intermedio" ||
    isIntermediate(piece) ||
    /cuerpo\s*intermedio/i.test(piece);

  const intermedioCol1Keys = ["A", "B", "C", "D", "E"];
  const intermedioCol2Keys = [
    "Diámetro de sellado",
    "Sellado para tapa",
    "Espesor de Cr",
    "Flexión",
    "Dureza",
  ];

  const getIntermedioReading = (key: string) => {
    if (key === "Diámetro de sellado") {
      return (
        readingsByKey.get("Diámetro de sellado") ||
        readingsByKey.get("Pestaña apoyo sello principal") ||
        readingsByKey.get("pestana_apoyo")
      );
    }
    if (key === "Sellado para tapa") {
      return (
        readingsByKey.get("Sellado para tapa") ||
        readingsByKey.get("sellado_para_tapa") ||
        readingsByKey.get("sellado_tapa")
      );
    }
    if (key === "Espesor de Cr") {
      return (
        readingsByKey.get("Espesor de Cr") ||
        readingsByKey.get("espesor_cr") ||
        readingsByKey.get("Capa de cromo")
      );
    }
    if (key === "Flexión") {
      return (
        readingsByKey.get("Flexión") ||
        readingsByKey.get("flexion") ||
        readingsByKey.get("Flexión 1")
      );
    }
    if (key === "Dureza") {
      return (
        readingsByKey.get("Dureza") ||
        readingsByKey.get("dureza")
      );
    }
    return readingsByKey.get(key);
  };

  const handledIntermedioKeys = new Set([
    ...intermedioCol1Keys,
    ...intermedioCol2Keys,
    "pestana_apoyo",
    "Pestaña apoyo sello principal",
    "espesor_cr",
    "Capa de cromo",
    "flexion",
    "dureza",
  ]);
  const extraIntermedioReadings = allReadings.filter(
    (r) => !handledIntermedioKeys.has(r.key) && !handledIntermedioKeys.has(r.name),
  );

  const isPiston =
    family === "piston" || /pist[oó]n|émbolo/i.test(piece);

  const pistonKeys = ["A", "B", "C", "D", "luz_sellados_piston"];
  const handledPistonKeys = new Set(pistonKeys);
  const extraPistonReadings = allReadings.filter(
    (r) => !handledPistonKeys.has(r.key),
  );

  const renderField = (row: DimensionReading, allowDelete = false) => {
    const isDureza =
      row.key.toLowerCase() === "dureza" || row.name.toLowerCase() === "dureza";
    const isCapaCromo =
      row.key === "espesor_cr" ||
      row.key === "Espesor de Cr" ||
      row.name.toLowerCase().includes("espesor de cr") ||
      row.name.toLowerCase().includes("capa de cromo");

    return (
      <div
        className={
          "dimension-field" +
          (active === row.key ? " dimension-field-active" : "")
        }
        data-status={assessments[row.key]?.status}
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
              placeholder={isDureza ? "Ej: 55" : isCapaCromo ? "Ej: 25" : "0.00"}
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
                (isDureza ? "HRC" : isCapaCromo ? "µm" : "mm")
              }
              units={
                isDureza
                  ? ["HRC", "HB", "HV"]
                  : isCapaCromo
                  ? ["µm", "mm", "mils", "pulg"]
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
            {allowDelete && row.additional && (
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
        {assessments[row.key]?.message && (
          <small
            id={statusId + row.key}
            className="dimension-capture-message"
          >
            {assessments[row.key].message}
          </small>
        )}
      </div>
    );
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

      {isCamisa ? (
        <div className="dimension-camisa-layout">
          <div className="dimension-camisa-top">
            <div className="dimension-camisa-diagram-wrap">
              <DimensionDiagram
                piece={piece}
                values={rows}
                units={units}
                selectedKey={active}
                onSelect={setActive}
              />
            </div>
            <div className="dimension-camisa-side-panel">
              <div className="dimension-side-header">
                <strong>DIMENSIONES</strong>
              </div>
              <div className="dimension-camisa-side-fields">
                {lateralKeys.map((key) => {
                  const row = readingsByKey.get(key);
                  return row ? renderField(row) : null;
                })}
              </div>
            </div>
          </div>

          <div className="dimension-camisa-bottom">
            <div className="dimension-camisa-grid-4">
              {bottomRow1Keys.map((key) => {
                const row = readingsByKey.get(key);
                return row ? renderField(row) : null;
              })}
            </div>
            <div className="dimension-camisa-grid-4">
              {bottomRow2Keys.map((key) => {
                const row = readingsByKey.get(key);
                return row ? renderField(row) : null;
              })}
            </div>
            {extraCamisaReadings.length > 0 && (
              <div className="dimension-camisa-grid-4">
                {extraCamisaReadings.map((row) => renderField(row, true))}
              </div>
            )}
          </div>
        </div>
      ) : isVastago ? (
        <div className="dimension-camisa-layout">
          <div className="dimension-camisa-top">
            <div className="dimension-camisa-diagram-wrap">
              <DimensionDiagram
                piece={piece}
                values={rows}
                units={units}
                selectedKey={active}
                onSelect={setActive}
              />
            </div>
            <div className="dimension-camisa-side-panel">
              <div className="dimension-side-header">
                <strong>DIMENSIONES</strong>
              </div>
              <div className="dimension-camisa-side-fields">
                {lateralVastagoKeys.map((key) => {
                  const row = readingsByKey.get(key);
                  return row ? renderField(row) : null;
                })}
              </div>
            </div>
          </div>

          <div className="dimension-camisa-bottom">
            <div className="dimension-camisa-grid-4">
              {bottomVastagoRow1Keys.map((key) => {
                const row = readingsByKey.get(key);
                return row ? renderField(row) : null;
              })}
            </div>
            <div className="dimension-camisa-grid-4">
              {bottomVastagoRow2Keys.map((key) => {
                const row = readingsByKey.get(key);
                return row ? renderField(row) : null;
              })}
            </div>
            <div className="dimension-grid-2">
              {bottomVastagoRow3Keys.map((key) => {
                const row = readingsByKey.get(key);
                return row ? renderField(row) : null;
              })}
            </div>
            {extraVastagoReadings.length > 0 && (
              <div className="dimension-camisa-grid-4">
                {extraVastagoReadings.map((row) => renderField(row, true))}
              </div>
            )}
          </div>
        </div>
      ) : isTapaPrincipal ? (
        <div className="dimension-camisa-layout">
          <div className="dimension-camisa-top">
            <div className="dimension-camisa-diagram-wrap">
              <DimensionDiagram
                piece={piece}
                values={rows}
                units={units}
                selectedKey={active}
                onSelect={setActive}
              />
            </div>
            <div className="dimension-camisa-side-panel">
              <div className="dimension-side-header">
                <strong>DIMENSIONES</strong>
              </div>
              <div className="dimension-camisa-side-fields">
                {tapaKeys.map((key) => {
                  const row = readingsByKey.get(key);
                  return row ? renderField(row) : null;
                })}
              </div>
            </div>
          </div>
          {extraTapaReadings.length > 0 && (
            <div className="dimension-camisa-bottom">
              <div className="dimension-camisa-grid-4">
                {extraTapaReadings.map((row) => renderField(row, true))}
              </div>
            </div>
          )}
        </div>
      ) : isPiston ? (
        <div className="dimension-camisa-layout">
          <div className="dimension-camisa-top">
            <div className="dimension-camisa-diagram-wrap">
              <DimensionDiagram
                piece={piece}
                values={rows}
                units={units}
                selectedKey={active}
                onSelect={setActive}
              />
            </div>
            <div className="dimension-camisa-side-panel">
              <div className="dimension-side-header">
                <strong>DIMENSIONES</strong>
              </div>
              <div className="dimension-camisa-side-fields">
                {pistonKeys.map((key) => {
                  const row = readingsByKey.get(key);
                  return row ? renderField(row) : null;
                })}
              </div>
            </div>
          </div>
          {extraPistonReadings.length > 0 && (
            <div className="dimension-camisa-bottom">
              <div className="dimension-camisa-grid-4">
                {extraPistonReadings.map((row) => renderField(row, true))}
              </div>
            </div>
          )}
        </div>
      ) : isTapaPosterior ? (
        <div className="dimension-camisa-layout">
          <div className="dimension-camisa-top">
            <div className="dimension-camisa-diagram-wrap">
              <DimensionDiagram
                piece={piece}
                values={rows}
                units={units}
                selectedKey={active}
                onSelect={setActive}
              />
            </div>
            <div className="dimension-camisa-side-panel">
              <div className="dimension-side-header">
                <strong>DIMENSIONES</strong>
              </div>
              <div className="dimension-camisa-side-fields">
                {tapaPosteriorKeys.map((key) => {
                  const row = readingsByKey.get(key);
                  return row ? renderField(row) : null;
                })}
              </div>
            </div>
          </div>
          {extraTapaPosteriorReadings.length > 0 && (
            <div className="dimension-camisa-bottom">
              <div className="dimension-camisa-grid-4">
                {extraTapaPosteriorReadings.map((row) => renderField(row, true))}
              </div>
            </div>
          )}
        </div>
      ) : isSobreTapa || isBridaRoscada ? (
        <div className="dimension-camisa-layout">
          <div className="dimension-camisa-top">
            <div className="dimension-camisa-diagram-wrap">
              <DimensionDiagram
                piece={piece}
                values={rows}
                units={units}
                selectedKey={active}
                onSelect={setActive}
              />
            </div>
            <div className="dimension-camisa-side-panel">
              <div className="dimension-side-header">
                <strong>DIMENSIONES</strong>
              </div>
              <div className="dimension-camisa-side-fields">
                {(isSobreTapa ? sobreTapaKeys : bridaKeys).map((key) => {
                  const row = readingsByKey.get(key);
                  return row ? renderField(row) : null;
                })}
              </div>
            </div>
          </div>
          {(isSobreTapa ? extraSobreTapaReadings : extraBridaReadings).length > 0 && (
            <div className="dimension-camisa-bottom">
              <div className="dimension-camisa-grid-4">
                {(isSobreTapa ? extraSobreTapaReadings : extraBridaReadings).map((row) => renderField(row, true))}
              </div>
            </div>
          )}
        </div>
      ) : isIntermedio ? (
        <div className="dimension-camisa-layout dimension-intermedio-layout">
          <div className="dimension-camisa-top dimension-intermedio-top">
            <div className="dimension-camisa-diagram-wrap">
              <DimensionDiagram
                piece={piece}
                values={rows}
                units={units}
                selectedKey={active}
                onSelect={setActive}
              />
            </div>
            <div className="dimension-camisa-side-panel dimension-intermedio-side-panel">
              <div className="dimension-side-header">
                <strong>DIMENSIONES</strong>
              </div>
              <div className="dimension-intermedio-side-cols">
                <div className="dimension-intermedio-col">
                  {intermedioCol1Keys.map((key) => {
                    const row = getIntermedioReading(key);
                    return row ? renderField(row) : null;
                  })}
                </div>
                <div className="dimension-intermedio-col">
                  {intermedioCol2Keys.map((key) => {
                    const row = getIntermedioReading(key);
                    return row ? renderField(row) : null;
                  })}
                </div>
              </div>
            </div>
          </div>
          {extraIntermedioReadings.length > 0 && (
            <div className="dimension-camisa-bottom">
              <div className="dimension-camisa-grid-4">
                {extraIntermedioReadings.map((row) => renderField(row, true))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <>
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
                  {group.readings.map((row) => renderField(row, true))}
                </div>
              </section>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
