import React, { useState } from 'react';
import { ClipboardList, ChevronDown, Check, RotateCcw } from 'lucide-react';
import {
  getWorkshopConfigForComponent,
  generateWorkshopTexts,
  mergeWorkshopText,
  type WorkshopEvaluationState,
} from '../../../shared/workshop-checklist';

interface WorkshopEvaluationChecklistProps {
  componentType: string;
  value?: WorkshopEvaluationState;
  onChange: (state: WorkshopEvaluationState) => void;
  currentComentario: string;
  currentRecomendacion: string;
  onApplyTexts: (comentario: string, recomendacion: string) => void;
}

export const WorkshopEvaluationChecklist: React.FC<WorkshopEvaluationChecklistProps> = ({
  componentType,
  value,
  onChange,
  currentComentario,
  currentRecomendacion,
  onApplyTexts,
}) => {
  const configInfo = getWorkshopConfigForComponent(componentType);

  if (!configInfo) {
    return null;
  }

  const [appliedFeedback, setAppliedFeedback] = useState(false);

  const state: WorkshopEvaluationState = value || {
    items: {},
    fabricarCamisa: '',
    fabricarVastago: '',
    fabricarTapa: '',
    fabricarTapaPosterior: '',
    fabricarPiston: '',
    fabricarBrida: '',
    fabricarSobreTapa: '',
    fabricarCuerpoIntermedio: '',
    fabricar: '',
  };

  const fabricarValue =
    state.fabricar ||
    (configInfo.pieceKind === 'camisa'
      ? state.fabricarCamisa
      : configInfo.pieceKind === 'vastago'
        ? state.fabricarVastago
        : configInfo.pieceKind === 'tapa'
          ? state.fabricarTapa
          : configInfo.pieceKind === 'tapa_posterior'
            ? state.fabricarTapaPosterior
            : configInfo.pieceKind === 'piston'
              ? state.fabricarPiston
              : configInfo.pieceKind === 'brida'
                ? state.fabricarBrida
                : configInfo.pieceKind === 'sobre_tapa'
                  ? state.fabricarSobreTapa
                  : state.fabricarCuerpoIntermedio) ||
    '';

  const handleResultadoChange = (rowId: string, resultado: string) => {
    const existing = state.items[rowId] || {};
    const updated = {
      ...state.items,
      [rowId]: {
        ...existing,
        resultado,
      },
    };
    const newState: WorkshopEvaluationState = {
      ...state,
      items: updated,
    };
    onChange(newState);
  };

  const handleRecomendacionChange = (rowId: string, recomendacion: string) => {
    const existing = state.items[rowId] || {};
    const updated = {
      ...state.items,
      [rowId]: {
        ...existing,
        recomendacion,
      },
    };
    const newState: WorkshopEvaluationState = {
      ...state,
      items: updated,
    };
    onChange(newState);
  };

  const handleCantidadChange = (rowId: string, cantidad: number) => {
    const existing = state.items[rowId] || {};
    const updated = {
      ...state.items,
      [rowId]: {
        ...existing,
        cantidad,
      },
    };
    const newState: WorkshopEvaluationState = {
      ...state,
      items: updated,
    };
    onChange(newState);
  };

  const handleFabricarChange = (val: string) => {
    const newState: WorkshopEvaluationState = {
      ...state,
      fabricar: val,
      fabricarCamisa: configInfo.pieceKind === 'camisa' ? (val as any) : state.fabricarCamisa,
      fabricarVastago: configInfo.pieceKind === 'vastago' ? (val as any) : state.fabricarVastago,
      fabricarTapa: configInfo.pieceKind === 'tapa' ? (val as any) : state.fabricarTapa,
      fabricarTapaPosterior:
        configInfo.pieceKind === 'tapa_posterior' ? (val as any) : state.fabricarTapaPosterior,
      fabricarPiston: configInfo.pieceKind === 'piston' ? (val as any) : state.fabricarPiston,
      fabricarBrida: configInfo.pieceKind === 'brida' ? (val as any) : state.fabricarBrida,
      fabricarSobreTapa:
        configInfo.pieceKind === 'sobre_tapa' ? (val as any) : state.fabricarSobreTapa,
      fabricarCuerpoIntermedio:
        configInfo.pieceKind === 'cuerpo_intermedio'
          ? (val as any)
          : state.fabricarCuerpoIntermedio,
    };
    onChange(newState);
  };

  const handleReset = () => {
    const newState: WorkshopEvaluationState = {
      items: {},
      fabricarCamisa: '',
      fabricarVastago: '',
      fabricarTapa: '',
      fabricarTapaPosterior: '',
      fabricarPiston: '',
      fabricarBrida: '',
      fabricarSobreTapa: '',
      fabricarCuerpoIntermedio: '',
      fabricar: '',
    };
    onChange(newState);
    setAppliedFeedback(false);
  };

  const handleApply = () => {
    const { comentarios, recomendaciones } = generateWorkshopTexts(
      state,
      configInfo.config,
      configInfo.fabricarOptions,
    );
    const newComentario = mergeWorkshopText(currentComentario, comentarios);
    const newRecomendacion = mergeWorkshopText(currentRecomendacion, recomendaciones);
    onApplyTexts(newComentario, newRecomendacion);
    setAppliedFeedback(true);
    setTimeout(() => setAppliedFeedback(false), 3000);
  };

  // Conteo de ítems marcados con daño, inspección o recomendación
  const countEvaluated =
    Object.entries(state.items).filter(
      ([_, val]) => (!!val.resultado && val.resultado !== '') || !!val.recomendacion,
    ).length + (fabricarValue ? 1 : 0);

  return (
    <details
      className="share-history-accordion"
      style={{
        border: '1px solid #cbd5e1',
        borderRadius: '8px',
        background: '#ffffff',
        margin: '0 0 14px 0',
        overflow: 'hidden',
      }}
    >
      <summary
        style={{
          padding: '10px 14px',
          background: '#f8fafc',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          userSelect: 'none',
          borderBottom: '1px solid transparent',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <ClipboardList size={16} style={{ color: '#007e91' }} />
          <strong style={{ fontSize: '13px', color: '#0f172a' }}>{configInfo.title}</strong>
          {countEvaluated > 0 ? (
            <span
              style={{
                fontSize: '11px',
                padding: '2px 8px',
                borderRadius: '12px',
                background: '#e0f2fe',
                color: '#0369a1',
                fontWeight: 600,
              }}
            >
              {countEvaluated}{' '}
              {countEvaluated === 1 ? 'punto seleccionado' : 'puntos seleccionados'}
            </span>
          ) : (
            <span style={{ fontSize: '11px', color: '#94a3b8' }}>
              (Opcional para autocompletar)
            </span>
          )}
        </div>
        <span
          className="accordion-chevron"
          style={{
            fontSize: '11px',
            color: '#64748b',
            display: 'inline-block',
            transition: 'transform 0.2s ease',
          }}
        >
          <ChevronDown size={16} />
        </span>
      </summary>

      <div style={{ padding: '12px 14px', borderTop: '1px solid #e2e8f0', background: '#fafbfc' }}>
        <p style={{ margin: '0 0 10px 0', fontSize: '11px', color: '#64748b' }}>
          Selecciona el resultado de la inspección visual y la recomendación técnica para cada zona
          del componente:
        </p>

        <div style={{ overflowX: 'auto', marginBottom: '12px' }}>
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              fontSize: '12px',
              background: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '6px',
            }}
          >
            <thead>
              <tr
                style={{
                  background: '#f1f5f9',
                  borderBottom: '1px solid #cbd5e1',
                  textAlign: 'left',
                }}
              >
                <th
                  style={{ padding: '7px 10px', color: '#334155', fontWeight: 600, width: '32%' }}
                >
                  Parte / Zona
                </th>
                <th
                  style={{ padding: '7px 10px', color: '#334155', fontWeight: 600, width: '34%' }}
                >
                  Resultado de Evaluación
                </th>
                <th
                  style={{ padding: '7px 10px', color: '#334155', fontWeight: 600, width: '34%' }}
                >
                  Recomendación Técnica
                </th>
              </tr>
            </thead>
            <tbody>
              {configInfo.config.map((row) => {
                const val = state.items[row.id] || {};
                const hasDamage = !!val.resultado && val.resultado !== 'ok';
                const isOk = val.resultado === 'ok';
                const hasAction = !!val.recomendacion;

                return (
                  <tr
                    key={row.id}
                    style={{
                      borderBottom: '1px solid #f1f5f9',
                      background: hasDamage || hasAction ? '#f0f9ff' : 'transparent',
                    }}
                  >
                    <td style={{ padding: '6px 10px', fontWeight: 500, color: '#1e293b' }}>
                      {row.label}
                    </td>
                    <td style={{ padding: '6px 10px' }}>
                      <select
                        aria-label={`Resultado para ${row.label}`}
                        value={val.resultado || ''}
                        onChange={(e) => handleResultadoChange(row.id, e.target.value)}
                        style={{
                          width: '100%',
                          padding: '5px 8px',
                          borderRadius: '5px',
                          border: isOk ? '1px solid #86efac' : '1px solid #cbd5e1',
                          fontSize: '12px',
                          background: isOk ? '#f0fdf4' : val.resultado ? '#ffffff' : '#f8fafc',
                          color: isOk ? '#166534' : val.resultado ? '#0f172a' : '#64748b',
                          fontWeight: isOk ? 600 : 400,
                        }}
                      >
                        {row.resultadoOptions.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td style={{ padding: '6px 10px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ fontSize: '11px', color: '#64748b', whiteSpace: 'nowrap' }}>
                          {row.recomendacionPrefix}
                        </span>
                        <select
                          aria-label={`Recomendación para ${row.label}`}
                          value={val.recomendacion || ''}
                          onChange={(e) => handleRecomendacionChange(row.id, e.target.value)}
                          style={{
                            flex: 1,
                            padding: '5px 8px',
                            borderRadius: '5px',
                            border: '1px solid #cbd5e1',
                            fontSize: '12px',
                            background: val.recomendacion ? '#ffffff' : '#f8fafc',
                            color: val.recomendacion ? '#0f172a' : '#64748b',
                          }}
                        >
                          {row.recomendacionOptions.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                        {row.hasQuantity && val.recomendacion === 'inserto' && (
                          <input
                            type="number"
                            min={1}
                            max={50}
                            placeholder="Cant."
                            title="Cantidad de insertos"
                            value={val.cantidad || ''}
                            onChange={(e) =>
                              handleCantidadChange(row.id, parseInt(e.target.value, 10) || 0)
                            }
                            style={{
                              width: '52px',
                              padding: '5px 6px',
                              borderRadius: '5px',
                              border: '1px solid #007e91',
                              fontSize: '12px',
                            }}
                          />
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Fila destacada de decisión de fabricación */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '10px',
            padding: '10px 12px',
            background: '#ffffff',
            border: '1px solid #cbd5e1',
            borderRadius: '6px',
            marginBottom: '14px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              flex: 1,
              minWidth: '240px',
            }}
          >
            <span
              style={{ fontSize: '12px', fontWeight: 600, color: '#0f172a', whiteSpace: 'nowrap' }}
            >
              {configInfo.fabricarLabel}
            </span>
            <select
              aria-label={configInfo.fabricarLabel}
              value={fabricarValue}
              onChange={(e) => handleFabricarChange(e.target.value)}
              style={{
                flex: 1,
                padding: '5px 8px',
                borderRadius: '5px',
                border: fabricarValue ? '1px solid #d97706' : '1px solid #cbd5e1',
                fontSize: '12px',
                background: fabricarValue ? '#fffbeb' : '#f8fafc',
                fontWeight: fabricarValue ? 600 : 400,
                color: fabricarValue ? '#b45309' : '#64748b',
              }}
            >
              {configInfo.fabricarOptions.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Barra de acciones */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '10px',
          }}
        >
          <button
            type="button"
            className="outline"
            onClick={handleReset}
            disabled={countEvaluated === 0}
            style={{
              fontSize: '12px',
              padding: '6px 12px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <RotateCcw size={13} /> Limpiar selecciones
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {appliedFeedback && (
              <span
                style={{
                  fontSize: '12px',
                  color: '#16a34a',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <Check size={14} /> ¡Textos volcados al informe!
              </span>
            )}
            <button
              type="button"
              className="primary"
              onClick={handleApply}
              disabled={countEvaluated === 0}
              style={{
                fontSize: '12px',
                padding: '6px 16px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
              title="Generar e insertar observaciones y recomendaciones técnicas al componente"
            >
              <Check size={14} /> Insertar en Observaciones y Recomendaciones
            </button>
          </div>
        </div>
      </div>
    </details>
  );
};
