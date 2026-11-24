import { DialogFrame } from './DialogFrame';
import React, { useState, useEffect } from 'react';
import { Copy, X, Boxes } from 'lucide-react';
import { Evaluation } from '../types/hpi';
import { normalizeOt } from '../utils/hpiRules';

interface CloneEvaluationModalProps {
  isOpen: boolean;
  sourceEvaluation: Evaluation | null;
  sourceTitle?: string;
  onClose: () => void;
  onConfirm: (source: Evaluation, newOt: string) => void;
}

export const CloneEvaluationModal: React.FC<CloneEvaluationModalProps> = ({
  isOpen,
  sourceEvaluation,
  sourceTitle,
  onClose,
  onConfirm,
}) => {
  const [targetOt, setTargetOt] = useState('');

  useEffect(() => {
    if (sourceEvaluation) {
      setTargetOt(sourceEvaluation.ot || '');
    }
  }, [sourceEvaluation]);

  if (!isOpen || !sourceEvaluation) return null;

  const compsCount = sourceEvaluation.componentesEvaluados?.length || 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirm(sourceEvaluation, targetOt.trim());
  };

  return (
    <DialogFrame label="Crear cilindro gemelo" onClose={onClose}>
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: '520px' }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            marginBottom: '14px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                background: '#e0f2fe',
                color: '#0284c7',
                padding: '8px',
                borderRadius: '50%',
              }}
            >
              <Copy size={22} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '15px', color: '#0f172a' }}>
                Duplicar como Cilindro Gemelo
              </h3>
              <small style={{ color: '#64748b' }}>
                Plantilla rápida para equipos idénticos o repetitivos
              </small>
            </div>
          </div>
          <button
            type="button"
            className="outline"
            onClick={onClose}
            style={{ padding: '4px 6px', border: 'none', background: 'transparent' }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Resumen de la orden origen */}
        <div
          style={{
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: '8px',
            padding: '12px 14px',
            marginBottom: '16px',
          }}
        >
          <div
            style={{
              fontSize: '11px',
              fontWeight: 700,
              color: '#64748b',
              textTransform: 'uppercase',
              marginBottom: '6px',
            }}
          >
            Orden de origen a replicar:
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '6px',
            }}
          >
            <span style={{ fontWeight: 700, fontSize: '14px', color: '#0f172a' }}>
              {sourceTitle || sourceEvaluation.documentCode || 'Informe'}{' '}
              {sourceEvaluation.ot ? `(OT ${normalizeOt(sourceEvaluation.ot)})` : ''}
            </span>
            <span
              style={{
                fontSize: '12px',
                background: '#e0f2fe',
                color: '#0369a1',
                padding: '2px 8px',
                borderRadius: '4px',
                fontWeight: 600,
              }}
            >
              {sourceEvaluation.tipoCilindro || 'Cilindro simple'}
            </span>
          </div>
          <div style={{ fontSize: '12px', color: '#475569', marginTop: '4px' }}>
            <strong>Cliente:</strong> {sourceEvaluation.cliente || 'Sin cliente'} ·{' '}
            <strong>Máquina:</strong> {sourceEvaluation.maquinaDescripcion || '—'}
          </div>
          <div
            style={{
              fontSize: '11px',
              color: '#0284c7',
              marginTop: '6px',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              fontWeight: 600,
            }}
          >
            <Boxes size={13} /> {compsCount} componentes evaluados serán clonados como plantilla
            base
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <label className="field" style={{ marginBottom: '16px' }}>
            <span style={{ fontWeight: 700, color: '#0f172a' }}>
              Orden de Trabajo (OT) para este nuevo cilindro:
            </span>
            <input
              type="text"
              placeholder="Ej: 2046 o misma OT si vinieron juntos"
              value={targetOt}
              onChange={(e) => setTargetOt(e.target.value)}
              style={{ padding: '8px 12px', fontSize: '13px', borderRadius: '6px' }}
            />
            <small style={{ color: '#64748b', fontSize: '11px', marginTop: '3px' }}>
              Puedes mantener la misma OT si el cliente trajo dos cilindros gemelos bajo la misma
              orden.
            </small>
          </label>

          <div
            style={{
              background: '#f0fdf4',
              border: '1px solid #bbf7d0',
              borderRadius: '6px',
              padding: '10px 12px',
              marginBottom: '18px',
              fontSize: '12px',
              color: '#166534',
            }}
          >
            <strong>Reglas automáticas de seguridad HPI:</strong>
            <ul style={{ margin: '4px 0 0 16px', padding: 0, fontSize: '11px', lineHeight: 1.4 }}>
              <li>
                Se generará un <strong>nuevo código soberano EV-XXXX</strong> único.
              </li>
              <li>Se copiarán datos de cliente, máquina y catálogo de componentes.</li>
              <li>
                Las fotografías e inspecciones se reinician para registrar las evidencias propias de
                este cilindro.
              </li>
            </ul>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button type="button" className="outline" onClick={onClose}>
              Cancelar
            </button>
            <button
              type="submit"
              className="primary"
              style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <Copy size={15} /> Duplicar Evaluación
            </button>
          </div>
        </form>
      </div>
    </DialogFrame>
  );
};
