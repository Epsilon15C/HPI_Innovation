import React, { useState } from 'react';
import { Plus, Sparkles, Trash2 } from 'lucide-react';
import type { Evaluation } from '../../types/hpi';
import { AdaptiveTextarea } from '../AdaptiveTextarea';
import { DeferredNotice, deferredComponent } from '../DeferredFeature';
import { SealKitReferencePanel } from './SealKitReferencePanel';

const AiConclusionsModal = deferredComponent(
  () => import('../AiConclusionsModal'),
  (props, failed, retry) => (
    <DeferredNotice
      name="el asistente de conclusiones"
      failed={failed}
      retry={retry}
      onClose={props.onClose}
    />
  ),
);

interface PartsAndClosingTabProps {
  current: Evaluation;
  onUpdate: (changes: Partial<Evaluation> | ((latest: Evaluation) => Partial<Evaluation>)) => void;
  onRequestRemoveSpare: (target: { index: number; descripcion: string; np?: string }) => void;
}

export const PartsAndClosingTab: React.FC<PartsAndClosingTabProps> = ({
  current,
  onUpdate,
  onRequestRemoveSpare,
}) => {
  const [showAiConclusionsModal, setShowAiConclusionsModal] = useState(false);

  return (
    <>
      <SealKitReferencePanel current={current} onUpdate={onUpdate} />

      <div className="section form-section">
        <h2>7. Listado de repuestos requeridos</h2>
        <p className="subtle">
          Registra la descripción, el número de parte y la cantidad de cada repuesto.
        </p>
        <div className="spare-head">
          <span>ÍTEM</span>
          <span>DESCRIPCIÓN</span>
          <span>N/P</span>
          <span>CANT.</span>
          <span aria-hidden="true"></span>
        </div>

        {current.repuestos.map((s, i) => (
          <div className="spare-row" key={i}>
            <b>{i + 1}</b>
            <input
              placeholder="Descripción del repuesto"
              value={s.descripcion}
              onChange={(e) => {
                const val = e.target.value;
                onUpdate({
                  repuestos: current.repuestos.map((row, j) =>
                    j === i ? { ...row, descripcion: val } : row,
                  ),
                });
              }}
            />
            <input
              placeholder="N° de parte"
              value={s.np}
              onChange={(e) => {
                const val = e.target.value;
                onUpdate({
                  repuestos: current.repuestos.map((row, j) =>
                    j === i ? { ...row, np: val } : row,
                  ),
                });
              }}
            />
            <input
              placeholder="Cantidad"
              value={s.cantidad}
              onChange={(e) => {
                const val = e.target.value;
                onUpdate({
                  repuestos: current.repuestos.map((row, j) =>
                    j === i ? { ...row, cantidad: val } : row,
                  ),
                });
              }}
            />
            <button
              type="button"
              className="spare-delete-btn"
              title="Eliminar repuesto"
              aria-label={`Eliminar repuesto ${i + 1}`}
              onClick={() =>
                onRequestRemoveSpare({
                  index: i,
                  descripcion: s.descripcion.trim() || `Ítem ${i + 1}`,
                  np: s.np?.trim(),
                })
              }
            >
              <Trash2 size={16} />
            </button>
          </div>
        ))}

        <button
          className="add-line"
          onClick={() =>
            onUpdate({
              repuestos: [
                ...current.repuestos,
                {
                  item: current.repuestos.length + 1,
                  descripcion: '',
                  np: '',
                  cantidad: '1',
                },
              ],
            })
          }
        >
          <Plus size={15} /> Agregar repuesto
        </button>
      </div>

      {/* Asistente IA para Maquinados y Conclusiones ASD-STE100 */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          background: 'linear-gradient(135deg, #f0fdf4 0%, #e0f2fe 100%)',
          border: '1px solid #bae6fd',
          borderRadius: '10px',
          padding: '14px 18px',
          marginBottom: '20px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
              color: '#ffffff',
              padding: '8px',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 2px 4px rgba(2, 132, 199, 0.2)',
            }}
          >
            <Sparkles size={20} />
          </div>
          <div>
            <div style={{ fontWeight: 600, fontSize: '14px', color: '#0f172a' }}>
              Asistente de Maquinados y Conclusiones
            </div>
            <div style={{ fontSize: '12px', color: '#475569', marginTop: '2px' }}>
              Filtra automáticamente los maquinados de taller para la Sección 8 y redacta
              conclusiones técnicas diagnósticas para la Sección 9.
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowAiConclusionsModal(true)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
            color: '#ffffff',
            border: 'none',
            padding: '9px 18px',
            borderRadius: '8px',
            fontWeight: 600,
            fontSize: '13px',
            cursor: 'pointer',
            boxShadow: '0 2px 4px rgba(2, 132, 199, 0.25)',
          }}
        >
          <Sparkles size={16} /> Redactar con IA
        </button>
      </div>

      <div className="section form-section">
        <h2>8. Maquinados y recuperaciones</h2>
        <p className="subtle">Detalle de trabajos mecánicos en taller.</p>
        <AdaptiveTextarea
          className="fulltext"
          value={current.trabajos.join('\n')}
          placeholder="Descripción de los trabajos mecánicos en taller..."
          onChange={(e) => {
            const val = e.target.value;
            onUpdate({ trabajos: val ? val.split('\n') : [] });
          }}
          rows={4}
        />
      </div>

      <div className="section form-section">
        <h2>9. Conclusiones técnicas</h2>
        <p className="subtle">Conclusiones diagnósticas del componente evaluado.</p>
        <AdaptiveTextarea
          className="fulltext"
          value={current.conclusiones.join('\n')}
          placeholder="Conclusiones diagnósticas..."
          onChange={(e) => {
            const val = e.target.value;
            onUpdate({ conclusiones: val ? val.split('\n') : [] });
          }}
          rows={4}
        />
      </div>

      {showAiConclusionsModal && (
        <AiConclusionsModal
          current={current}
          onClose={() => setShowAiConclusionsModal(false)}
          onApply={(patch) => onUpdate(patch)}
        />
      )}
    </>
  );
};
