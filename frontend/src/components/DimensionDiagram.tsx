import { useEffect, useRef, useState } from "react";
import { Maximize2, Minus, Plus, X } from "lucide-react";
import {
  dimensionNames,
  type DimensionFamily,
} from "../../../shared/dimension-reference";
import { DialogFrame } from "./DialogFrame";
import "./dimension-diagram.css";

type Props = {
  piece: DimensionFamily | string;
  values?: Record<string, string>;
  units?: Record<string, string>;
  selectedKey?: string;
  onSelect?: (key: string) => void;
  large?: boolean;
  assetBase?: string;
};

const pieceImageMap: Record<string, string> = {
  camisa: "/control-dim/CILINDRO.png",
  cilindro: "/control-dim/CILINDRO.png",
  Camisa: "/control-dim/CILINDRO.png",
  Cilindro: "/control-dim/CILINDRO.png",
  vastago: "/control-dim/VASTAGO.png",
  vástago: "/control-dim/VASTAGO.png",
  Vástago: "/control-dim/VASTAGO.png",
  Vastago: "/control-dim/VASTAGO.png",
  tapa: "/control-dim/TAPA PRINCIPAL.png",
  "tapa principal": "/control-dim/TAPA PRINCIPAL.png",
  "Tapa principal": "/control-dim/TAPA PRINCIPAL.png",
  piston: "/control-dim/PISTON.png",
  pistón: "/control-dim/PISTON.png",
  Pistón: "/control-dim/PISTON.png",
  Piston: "/control-dim/PISTON.png",
  intermedio: "/control-dim/CUERPO INTERMEDIO.png",
  "cuerpo intermedio": "/control-dim/CUERPO INTERMEDIO.png",
  "Cuerpo intermedio": "/control-dim/CUERPO INTERMEDIO.png",
  "sobre tapa": "/control-dim/SOBRE TAPA.png",
  sobretapa: "/control-dim/SOBRE TAPA.png",
  "Sobre tapa": "/control-dim/SOBRE TAPA.png",
  Sobretapa: "/control-dim/SOBRE TAPA.png",
};

export function DimensionDiagram({
  piece,
  values = {},
  units = {},
  selectedKey = "",
  onSelect,
  large = false,
}: Props) {
  const [zoom, setZoom] = useState(100);
  const [expanded, setExpanded] = useState(false);
  const viewport = useRef<HTMLDivElement>(null);

  const name = dimensionNames[piece as DimensionFamily] || piece;
  const imageSrc =
    pieceImageMap[piece] || pieceImageMap[name] || "/control-dim/CILINDRO.png";

  const fit = () => {
    setZoom(100);
    viewport.current?.scrollTo(0, 0);
  };
  useEffect(fit, [piece]);

  return (
    <>
      <figure
        className={
          "dimension-diagram" + (large ? " dimension-diagram-large" : "")
        }
        aria-label={"Esquema 2D de " + name}
      >
        <div className="dimension-diagram-toolbar">
          <strong>{name}</strong>
          <div>
            <button
              type="button"
              aria-label="Alejar esquema"
              title="Alejar"
              disabled={zoom <= 100}
              onClick={() => setZoom((value) => Math.max(100, value - 50))}
            >
              <Minus size={14} />
            </button>
            <button type="button" onClick={fit} title="Ajustar al ancho">
              {zoom === 100 ? "Ajustar" : zoom + "%"}
            </button>
            <button
              type="button"
              aria-label="Acercar esquema"
              title="Acercar"
              disabled={zoom >= 300}
              onClick={() => setZoom((value) => Math.min(300, value + 50))}
            >
              <Plus size={14} />
            </button>
            {!large && (
              <button
                type="button"
                aria-label="Ampliar esquema 2D"
                title="Ampliar"
                onClick={() => setExpanded(true)}
              >
                <Maximize2 size={14} />
              </button>
            )}
          </div>
        </div>

        <div
          ref={viewport}
          className="dimension-diagram-viewport"
          tabIndex={0}
          aria-label={"Imagen original de " + name}
        >
          <div
            className="dimension-diagram-canvas"
            style={{
              width: zoom + "%",
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              margin: "0 auto",
            }}
          >
            <img
              src={imageSrc}
              alt={"Esquema de " + name}
              style={{
                maxWidth: "100%",
                maxHeight: large ? "72vh" : "360px",
                width: "auto",
                height: "auto",
                objectFit: "contain",
                display: "block",
                margin: "0 auto",
              }}
            />
          </div>
        </div>
      </figure>

      {expanded && (
        <DialogFrame
          label="Esquema 2D ampliado"
          onClose={() => setExpanded(false)}
        >
          <div className="modal-content dimension-diagram-dialog">
            <header>
              <h2>Esquema 2D · {name}</h2>
              <button
                type="button"
                aria-label="Cerrar esquema 2D"
                onClick={() => setExpanded(false)}
              >
                <X size={18} />
              </button>
            </header>
            <DimensionDiagram
              piece={piece}
              values={values}
              units={units}
              selectedKey={selectedKey}
              onSelect={onSelect}
              large
            />
          </div>
        </DialogFrame>
      )}
    </>
  );
}
