import {
  dimensionNames,
  type DimensionFamily,
} from "../../../shared/dimension-reference";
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
  "Sobre-tapa/Porta-Tapa": "/control-dim/SOBRE TAPA.png",
  "sobre-tapa/porta-tapa": "/control-dim/SOBRE TAPA.png",
  "Sobre-tapa / Porta-Tapa": "/control-dim/SOBRE TAPA.png",
  "sobre-tapa / porta-tapa": "/control-dim/SOBRE TAPA.png",
  "tapa posterior": "/control-dim/TAPA POSTERIOR.png",
  "Tapa posterior": "/control-dim/TAPA POSTERIOR.png",
  "tapa trasera": "/control-dim/TAPA POSTERIOR.png",
  "Tapa trasera": "/control-dim/TAPA POSTERIOR.png",
  "brida roscada": "/control-dim/BRIDA ROSCADA.png",
  "Brida roscada": "/control-dim/BRIDA ROSCADA.png",
};

export function DimensionDiagram({ piece, large = false }: Props) {
  const isSobreTapa =
    typeof piece === "string" &&
    (/tapa\s*de\s*cuerpo/i.test(piece) ||
      /sobre\s*[- ]?tapa/i.test(piece) ||
      /sobretapa/i.test(piece) ||
      /porta\s*[- ]?tapa/i.test(piece));
  const isIntermedio =
    typeof piece === "string" && /cuerpo\s*intermedio/i.test(piece);
  const isTapaPosterior =
    typeof piece === "string" &&
    /tapa\s*posterior|tapa\s*trasera|tapa\s*de\s*fondo/i.test(piece);
  const isBridaRoscada =
    typeof piece === "string" && /brida\s*roscada/i.test(piece);
  const isTapaPrincipal =
    typeof piece === "string" &&
    /tapa\s*principal/i.test(piece) &&
    !isTapaPosterior;

  const name =
    isSobreTapa || isIntermedio || isTapaPrincipal || isTapaPosterior || isBridaRoscada
      ? piece
      : dimensionNames[piece as DimensionFamily] || piece;

  const imageSrc = isSobreTapa
    ? "/control-dim/SOBRE TAPA.png"
    : isIntermedio
    ? "/control-dim/CUERPO INTERMEDIO.png"
    : isTapaPosterior
    ? "/control-dim/TAPA POSTERIOR.png"
    : isBridaRoscada
    ? "/control-dim/BRIDA ROSCADA.png"
    : isTapaPrincipal
    ? "/control-dim/TAPA PRINCIPAL.png"
    : pieceImageMap[piece] || pieceImageMap[name] || "/control-dim/CILINDRO.png";

  return (
    <figure
      className={"dimension-diagram" + (large ? " dimension-diagram-large" : "")}
      aria-label={"Esquema de " + name}
    >
      <div className="dimension-diagram-toolbar">
        <strong>{name}</strong>
      </div>

      <div
        className="dimension-diagram-viewport"
        aria-label={"Imagen de " + name}
      >
        <div className="dimension-diagram-canvas">
          <img
            src={imageSrc}
            alt={"Esquema de " + name}
            className="dimension-diagram-img"
          />
        </div>
      </div>
    </figure>
  );
}
