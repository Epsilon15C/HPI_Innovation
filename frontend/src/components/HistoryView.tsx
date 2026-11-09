import React from 'react';
import { RotateCcw } from 'lucide-react';
import { Evaluation } from '../types/hpi';

interface HistoryViewProps {
  records: Evaluation[];
  selectedId: string;
  onSelectEvaluation: (id: string) => void;
  onOpenReopenModal: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  records,
  selectedId,
  onSelectEvaluation,
  onOpenReopenModal
}) => {
  const current = records.find(r => r.id === selectedId) || records[0];
  const canReopen = current.estado === 'Aprobada' || current.estado === 'Emitida';

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">TRAZABILIDAD Y VERSIONES</div>
          <h1>Historial de Revisiones y Reapertura</h1>
          <p>
            Registro de versiones, emisiones y auditoría de modificaciones motivadas.
          </p>
        </div>
      </div>

      <div className="section form-section">
        <label className="field max-width">
          <span>Seleccionar evaluación</span>
          <select
            value={current.id}
            onChange={e => onSelectEvaluation(e.target.value)}
          >
            {records.map(r => (
              <option key={r.id} value={r.id}>
                {r.documentCode || "Informe"} · {r.ot || 'Sin OT'} (R{r.revision})
              </option>
            ))}
          </select>
        </label>

        {/* Entrada de la revisión actual */}
        <div className="history-entry">
          <div className="timeline-dot" />
          <div>
            <b>Revisión R{String(current.revision).padStart(2, '0')} (Activa)</b>
            <p>Estado actual: <strong>{current.estado}</strong></p>
            {current.motivo && (
              <p>
                <strong>Motivo de reapertura:</strong> {current.motivo}
              </p>
            )}
          </div>
        </div>

        {/* Emisiones históricas */}
        {current.emitidos.map((em, i) => (
          <div key={i} className="history-entry">
            <div className="timeline-dot" />
            <div>
              <b>{em}</b>
              <p>Emisión oficial inmutable archivada con su pareja documental.</p>
            </div>
          </div>
        ))}

        <div className="divider" />

        <button
          className="outline"
          onClick={onOpenReopenModal}
          disabled={!canReopen}
        >
          <RotateCcw size={16} /> Reabrir evaluación
        </button>

        <p className="subtle" style={{ marginTop: '12px' }}>
          La reapertura exige motivo explícito y genera una nueva revisión (ej. R02). Las emisiones anteriores
          quedan permanentemente protegidas contra sobreescritura.
        </p>
      </div>
    </>
  );
};
