import React from 'react';
import { Copy, Image as ImageIcon, Plus, Trash2, X } from 'lucide-react';
import type { ComponenteEvaluado, PhotoItem } from '../../types/hpi';
import { formatComponentLabel } from '../../utils/hpiRules';
import {
  workAssessmentColors,
  workAssessmentLabels,
  type WorkAssessment,
} from '../../../../shared/cylinder-viewer';
import { PhotoPresentation } from '../PhotoPresentation';
import { WorkshopEvaluationChecklist } from '../WorkshopEvaluationChecklist';
import { AdaptiveTextarea } from '../AdaptiveTextarea';

interface ComponentEditorCardProps {
  component: ComponenteEvaluado;
  index: number;
  allComponents: ComponenteEvaluado[];
  isTabMode: boolean;
  arrangingId: string;
  arrangement: { id: string; text: string } | null;
  processingPhoto: boolean;
  onDuplicate: (c: ComponenteEvaluado) => void;
  onRemove: (id: string, nombre: string) => void;
  onArrangePhotos: (c: ComponenteEvaluado) => void;
  onUpdateComponent: (
    id: string,
    patch:
      Partial<ComponenteEvaluado> | ((latest: ComponenteEvaluado) => Partial<ComponenteEvaluado>),
  ) => void;
  onUpdatePhoto: (componentId: string, photoId: string, patch: Partial<PhotoItem>) => void;
  onUploadPhoto: (c: ComponenteEvaluado, e: React.ChangeEvent<HTMLInputElement>) => void;
  onOpenGallery: (componentId: string) => void;
  onSelectComponent: (componentId: string) => void;
  onOpenAddModal: () => void;
  onGoToDimensions: () => void;
}

export const ComponentEditorCard: React.FC<ComponentEditorCardProps> = ({
  component: c,
  index: i,
  allComponents: comps,
  isTabMode,
  arrangingId,
  arrangement,
  processingPhoto,
  onDuplicate,
  onRemove,
  onArrangePhotos,
  onUpdateComponent,
  onUpdatePhoto,
  onUploadPhoto,
  onOpenGallery,
  onSelectComponent,
  onOpenAddModal,
  onGoToDimensions,
}) => {
  const hasValidPhotos = c.fotos.length >= 2;

  return (
    <div
      className={isTabMode ? 'active-component-card' : 'section form-section'}
      style={
        isTabMode
          ? undefined
          : {
              border: '1px solid #cbd5e1',
              borderRadius: '8px',
              marginBottom: '16px',
            }
      }
    >
      <div className="active-comp-header">
        <div className="active-comp-title-group">
          <h3 className="active-comp-name">
            5.{i + 1} {formatComponentLabel(c.tipo, c.posicion)}
          </h3>
          <span className="comp-category-tag">{c.categoria}</span>
        </div>

        <div className="active-comp-actions">
          <button
            type="button"
            className="outline"
            style={{ padding: '4px 8px', fontSize: '12px' }}
            onClick={() => onDuplicate(c)}
            title="Duplicar componente"
          >
            <Copy size={13} /> Duplicar
          </button>
          <button
            type="button"
            className="outline"
            style={{ padding: '4px 8px', fontSize: '12px', color: '#dc2626' }}
            onClick={() => onRemove(c.id, formatComponentLabel(c.tipo, c.posicion))}
            title="Eliminar componente"
          >
            <Trash2 size={13} /> Eliminar
          </button>
        </div>
      </div>

      <div className="component-editor-layout">
        <div className="component-evidence-col">
          <div className="evidence-col-header">
            <div className="evidence-title">
              <strong>Evidencia fotográfica</strong>
              <span className={`counter ${hasValidPhotos ? 'status-approved' : ''}`}>
                {c.fotos.length} / 6 fotos {hasValidPhotos ? '✓' : '(Mín. 2)'}
              </span>
            </div>
            <div className="photo-arrange">
              <button
                type="button"
                className="outline"
                style={{ fontSize: '11px', padding: '3px 8px' }}
                disabled={!c.fotos.length || !!arrangingId}
                onClick={() => onArrangePhotos(c)}
              >
                {arrangingId === c.id ? 'Acomodando…' : 'Acomodar fotos'}
              </button>
              <small style={{ fontSize: '10px', color: '#64748b' }}>
                {arrangement?.id === c.id ? arrangement.text : 'Máx. 6 por pieza'}
              </small>
            </div>
          </div>

          <div className="compact-photo-grid">
            {c.fotos.map((f: PhotoItem, index: number) => (
              <div className="photo-cell photo-card" key={f.id || index}>
                <PhotoPresentation
                  photo={f}
                  onChange={(patch) => onUpdatePhoto(c.id, f.id, patch)}
                />
                <button
                  type="button"
                  className="delete-btn"
                  title="Eliminar fotografía"
                  onClick={() =>
                    onUpdateComponent(c.id, {
                      fotos: c.fotos.filter((_, j) => j !== index),
                    })
                  }
                >
                  <X size={14} />
                </button>
              </div>
            ))}

            {c.fotos.length < 6 ? (
              <>
                <label className="photo-add-label">
                  <Plus size={20} color="#0284c7" />
                  <span>Añadir foto</span>
                  <small>Subir local (máx. 6)</small>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => onUploadPhoto(c, e)}
                    disabled={processingPhoto}
                  />
                </label>

                <div
                  className="photo-add-label"
                  onClick={() => onOpenGallery(c.id)}
                  style={{
                    cursor: 'pointer',
                    background: '#f0f9ff',
                    borderColor: '#7dd3fc',
                  }}
                  title={`Abrir galería de fotos para ${formatComponentLabel(c.tipo, c.posicion)}`}
                >
                  <ImageIcon size={20} color="#0284c7" />
                  <span style={{ color: '#0369a1' }}>Galería</span>
                  <small style={{ color: '#0284c7' }}>
                    {c.fotos.length > 0
                      ? `${c.fotos.length} foto${c.fotos.length === 1 ? '' : 's'}`
                      : 'Ver / asignar'}
                  </small>
                </div>
              </>
            ) : (
              <div
                style={{
                  gridColumn: '1 / -1',
                  textAlign: 'center',
                  padding: '8px 12px',
                  background: '#f1f5f9',
                  borderRadius: '6px',
                  fontSize: '11px',
                  color: '#64748b',
                  fontWeight: 500,
                }}
              >
                Límite de 6 fotos alcanzado para esta pieza
              </div>
            )}
          </div>
        </div>

        <div className="component-technical-col">
          <WorkshopEvaluationChecklist
            componentType={c.tipo}
            value={c.checklistTaller}
            onChange={(newState) => onUpdateComponent(c.id, { checklistTaller: newState })}
            currentComentario={c.comentario}
            currentRecomendacion={c.recomendacion}
            onApplyTexts={(comentario, recomendacion) =>
              onUpdateComponent(c.id, { comentario, recomendacion })
            }
          />

          <label className="field">
            <span>Comentarios / Observaciones técnicas</span>
            <AdaptiveTextarea
              value={c.comentario}
              onChange={(e) => onUpdateComponent(c.id, { comentario: e.target.value })}
              placeholder="Describa el estado visual, rayas, melladuras, picaduras o desgaste detectado..."
              rows={3}
            />
          </label>

          <label className="field">
            <span>Recomendaciones técnicas</span>
            <AdaptiveTextarea
              value={c.recomendacion}
              onChange={(e) => onUpdateComponent(c.id, { recomendacion: e.target.value })}
              placeholder="Acciones requeridas (cambio, pulido, rectificado, bruñido, etc.)..."
              rows={3}
            />
          </label>

          <div
            className="component-assessment-block"
            style={{ marginTop: '0.85rem', marginBottom: '0.5rem' }}
          >
            <span
              style={{
                display: 'block',
                fontSize: '0.85rem',
                fontWeight: 600,
                color: 'var(--text-muted, #4b5563)',
                marginBottom: '0.4rem',
              }}
            >
              Estado técnico (Semáforo de daño)
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              {(['good', 'minor', 'work'] as const).map((level) => {
                const isSelected = c.workAssessment === level;
                const color = workAssessmentColors[level];
                return (
                  <button
                    key={level}
                    type="button"
                    className={`assessment-chip ${level}${isSelected ? ' active' : ''}`}
                    onClick={() =>
                      onUpdateComponent(c.id, {
                        workAssessment: isSelected ? undefined : (level as WorkAssessment),
                      })
                    }
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                      padding: '0.4rem 0.8rem',
                      borderRadius: '6px',
                      border: isSelected ? `2px solid ${color}` : '1px solid #d1d5db',
                      background: isSelected ? `${color}18` : '#ffffff',
                      color: isSelected ? color : '#374151',
                      fontWeight: isSelected ? 700 : 500,
                      fontSize: '0.85rem',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                    title={`Marcar como ${workAssessmentLabels[level]}`}
                  >
                    <span
                      style={{
                        width: '10px',
                        height: '10px',
                        borderRadius: '50%',
                        background: color,
                        display: 'inline-block',
                        boxShadow: isSelected ? `0 0 0 2px #fff, 0 0 0 3px ${color}` : 'none',
                      }}
                    />
                    {workAssessmentLabels[level]}
                  </button>
                );
              })}
              {c.workAssessment && (
                <button
                  type="button"
                  onClick={() => onUpdateComponent(c.id, { workAssessment: undefined })}
                  style={{
                    padding: '0.35rem 0.6rem',
                    fontSize: '0.8rem',
                    color: '#6b7280',
                    border: 'none',
                    background: 'transparent',
                    cursor: 'pointer',
                    textDecoration: 'underline',
                  }}
                  title="Quitar clasificación"
                >
                  ✕ Limpiar
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {isTabMode && (
        <div className="component-nav-footer">
          {i > 0 ? (
            <button
              type="button"
              className="outline"
              onClick={() => {
                const prev = comps[i - 1];
                if (prev) onSelectComponent(prev.id);
              }}
            >
              ← Anterior: 5.{i} {comps[i - 1]?.tipo}
            </button>
          ) : (
            <span />
          )}

          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <button type="button" className="outline" onClick={onOpenAddModal}>
              <Plus size={14} /> Nueva pieza
            </button>

            {i < comps.length - 1 ? (
              <button
                type="button"
                className="primary"
                onClick={() => {
                  const next = comps[i + 1];
                  if (next) onSelectComponent(next.id);
                }}
              >
                Siguiente: 5.{i + 2} {comps[i + 1]?.tipo} →
              </button>
            ) : (
              <button type="button" className="primary" onClick={onGoToDimensions}>
                Ir a Control dimensional →
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
