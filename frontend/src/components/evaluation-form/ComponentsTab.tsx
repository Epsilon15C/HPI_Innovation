import React, { useState } from 'react';
import { Image as ImageIcon, Plus, Trash2, Upload } from 'lucide-react';
import type {
  CategoriaComponente,
  ComponenteEvaluado,
  Evaluation,
  PhotoItem,
} from '../../types/hpi';
import {
  crearComponenteEvaluado,
  formatComponentLabel,
  patchEvaluationComponent,
  syncLegacyComponentsMap,
} from '../../utils/hpiRules';
import { clearCopiedAssessment } from '../../services/classificationState';
import { uploadProcessedPhoto } from '../../services/mediaAssets';
import { orientPhoto } from '../../utils/photoOrientation';
import { workAssessmentColors, workAssessmentLabels } from '../../../../shared/cylinder-viewer';
import { PhotoPresentation } from '../PhotoPresentation';
import { DeferredNotice, deferredComponent } from '../DeferredFeature';
import { AddComponentModal } from './AddComponentModal';
import { ComponentEditorCard } from './ComponentEditorCard';

const BatchPhotoUploadModal = deferredComponent(
  () => import('../BatchPhotoUploadModal'),
  (props, failed, retry) => (
    <DeferredNotice
      name="la galería de fotos"
      failed={failed}
      retry={retry}
      onClose={props.onClose}
    />
  ),
);

interface ComponentsTabProps {
  current: Evaluation;
  selectedCompId: string;
  onSelectCompId: (id: string) => void;
  onUpdate: (changes: Partial<Evaluation> | ((latest: Evaluation) => Partial<Evaluation>)) => void;
  onRequestRemoveComponent: (target: { id: string; name: string }) => void;
  onGoToDimensions: () => void;
}

export const ComponentsTab: React.FC<ComponentsTabProps> = ({
  current,
  selectedCompId,
  onSelectCompId,
  onUpdate,
  onRequestRemoveComponent,
  onGoToDimensions,
}) => {
  const [viewMode, setViewMode] = useState<'tabs' | 'all'>('tabs');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showBatchPhotoModal, setShowBatchPhotoModal] = useState(false);
  const [batchPhotoModalInitialFilter, setBatchPhotoModalInitialFilter] = useState<string>('todas');
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [photoProgress, setPhotoProgress] = useState('');
  const [arrangingId, setArrangingId] = useState('');
  const [arrangement, setArrangement] = useState<{ id: string; text: string } | null>(null);

  const comps = current.componentesEvaluados || [];
  const activeComp = comps.find((c) => c.id === selectedCompId) || comps[0];
  const activeCompId = activeComp?.id || '';
  const activeCompIndex = comps.findIndex((c) => c.id === activeCompId);

  const updateComponenteEvaluado = (
    id: string,
    patch:
      Partial<ComponenteEvaluado> | ((latest: ComponenteEvaluado) => Partial<ComponenteEvaluado>),
  ) => {
    onUpdate((latest) => patchEvaluationComponent(latest, id, patch));
  };

  const updatePhoto = (componentId: string, photoId: string, patch: Partial<PhotoItem>) =>
    updateComponenteEvaluado(componentId, (latest) => ({
      fotos: latest.fotos.map((photo) => (photo.id === photoId ? { ...photo, ...patch } : photo)),
    }));

  const arrangePhotos = async (component: ComponenteEvaluado) => {
    setArrangingId(component.id);
    setArrangement(null);
    const results = await Promise.allSettled(
      component.fotos.map((photo) => orientPhoto(photo, true)),
    );
    const adjusted = new Map(
      results.flatMap((result) =>
        result.status === 'fulfilled' ? [[result.value.id, result.value] as const] : [],
      ),
    );
    updateComponenteEvaluado(component.id, (latest) => ({
      fotos: latest.fotos.map((photo) => {
        const next = adjusted.get(photo.id);
        const before = component.fotos.find((p) => p.id === photo.id);
        return next && (photo.rotation || 0) === (before?.rotation || 0)
          ? {
              ...photo,
              rotation: next.rotation,
              orientationMode: next.orientationMode,
              naturalWidth: next.naturalWidth,
              naturalHeight: next.naturalHeight,
            }
          : photo;
      }),
    }));
    setArrangement({
      id: component.id,
      text: results.some((result) => result.status === 'rejected')
        ? 'Acomodo listo. Algunas fotos conservaron su orientación porque no se pudieron leer.'
        : 'Fotos acomodadas.',
    });
    setArrangingId('');
  };

  const handleAddComponente = (
    tipo: string,
    categoria: CategoriaComponente,
    posicion: string = '',
  ) => {
    const nuevo = crearComponenteEvaluado(tipo, categoria, posicion);
    const updated = [...comps, nuevo];
    onUpdate({
      componentesEvaluados: updated,
      componentes: syncLegacyComponentsMap(updated),
    });
    onSelectCompId(nuevo.id);
    setShowAddModal(false);
  };

  const handleDuplicateComponente = (c: ComponenteEvaluado) => {
    const copia: ComponenteEvaluado = {
      ...clearCopiedAssessment(c, current.workClassificationRunId),
      appliedAiSuggestions: c.appliedAiSuggestions?.filter((item) => !item.citation?.proposalId),
      id: 'comp-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
      posicion: c.posicion ? `${c.posicion} (Copia)` : 'Duplicado',
      fotos: [],
    };
    const updated = [...comps, copia];
    onUpdate({
      componentesEvaluados: updated,
      componentes: syncLegacyComponentsMap(updated),
    });
    onSelectCompId(copia.id);
  };

  const handleRemoveComponente = (id: string, nombre: string) => {
    if (comps.length <= 1) {
      alert('Debe existir al menos un componente evaluado en el informe.');
      return;
    }
    onRequestRemoveComponent({ id, name: nombre });
  };

  const handleUploadReceptionPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setProcessingPhoto(true);
      setPhotoError('');
      setPhotoProgress('Cargando fotografía…');
      const photoItem = await uploadProcessedPhoto(file);
      onUpdate({ recepcionFoto: photoItem });
    } catch (err) {
      console.error('Error procesando imagen de recepción:', err);
      setPhotoError((err as Error).message || 'No se pudo procesar la imagen seleccionada.');
    } finally {
      setProcessingPhoto(false);
      setPhotoProgress('');
      e.target.value = '';
    }
  };

  const handleUploadComponentPhoto = async (
    comp: ComponenteEvaluado,
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const currentComp = comps.find((c) => c.id === comp.id) || comp;
    if (currentComp.fotos.length >= 6) {
      alert('Se ha alcanzado el límite máximo de 6 fotografías para esta pieza.');
      e.target.value = '';
      return;
    }
    const remainingSlots = 6 - currentComp.fotos.length;
    const filesToUpload = files.slice(0, remainingSlots);
    if (files.length > remainingSlots) {
      alert(
        `Sólo se pueden cargar ${remainingSlots} fotografía(s) más para no superar el límite de 6.`,
      );
    }
    try {
      setProcessingPhoto(true);
      setPhotoError('');
      const photos: PhotoItem[] = [];
      for (const [index, file] of filesToUpload.entries()) {
        setPhotoProgress(`Cargando foto ${index + 1} de ${filesToUpload.length}…`);
        photos.push(await uploadProcessedPhoto(file));
      }
      updateComponenteEvaluado(comp.id, (latest) => ({
        fotos: [...latest.fotos, ...photos],
      }));
    } catch (err) {
      console.error(`Error procesando foto de ${comp.tipo}:`, err);
      setPhotoError((err as Error).message || 'No se pudo procesar la imagen seleccionada.');
    } finally {
      setProcessingPhoto(false);
      setPhotoProgress('');
      e.target.value = '';
    }
  };

  return (
    <>
      {photoProgress && <p role="status">{photoProgress}</p>}
      {photoError && (
        <p role="alert" className="saved-report-error">
          {photoError}
        </p>
      )}

      {/* Sección 4: Recepción */}
      <div className="section form-section">
        <div className="form-section-title-row">
          <h2>4. Recepción</h2>
          <span className={`counter ${current.recepcionFoto ? 'status-approved' : ''}`}>
            {current.recepcionFoto ? 'Fotografía cargada' : 'Obligatorio'}
          </span>
        </div>
        <p style={{ color: '#64748b', fontSize: '13px', margin: '4px 0 16px' }}>
          Suba la fotografía del componente al momento de su recepción o llegada a instalaciones de
          HPI.
        </p>

        <div
          className="reception-simple-container"
          style={{
            maxWidth: '620px',
            margin: '0 auto',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          {current.recepcionFoto ? (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '12px',
                width: '100%',
              }}
            >
              <div className="reception-preview-box" style={{ maxWidth: '100%', width: '100%' }}>
                <PhotoPresentation
                  photo={current.recepcionFoto}
                  onChange={(patch) =>
                    onUpdate((latest) => ({
                      recepcionFoto: latest.recepcionFoto
                        ? { ...latest.recepcionFoto, ...patch }
                        : null,
                    }))
                  }
                />
              </div>
              <div className="reception-actions" style={{ justifyContent: 'center' }}>
                <label className="upload-button" style={{ cursor: 'pointer' }}>
                  <Upload size={14} /> Cambiar fotografía
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleUploadReceptionPhoto}
                    disabled={processingPhoto}
                  />
                </label>
                <button
                  type="button"
                  className="outline"
                  onClick={() => onUpdate({ recepcionFoto: null })}
                  title="Eliminar foto de recepción"
                  style={{ color: '#dc2626', fontSize: '12px' }}
                >
                  <Trash2 size={14} /> Quitar foto
                </button>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
              <label
                className="photo-add-label"
                style={{
                  minHeight: '150px',
                  border: '2px dashed #93c5fd',
                  borderRadius: '8px',
                  background: '#f0f9ff',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  cursor: 'pointer',
                  padding: '24px',
                }}
              >
                <ImageIcon size={32} color="#0284c7" />
                <span style={{ fontWeight: 600, color: '#0369a1', fontSize: '14px' }}>
                  Subir fotografía de llegada
                </span>
                <small style={{ color: '#64748b', fontSize: '12px' }}>
                  Haz clic para seleccionar imagen (JPG / PNG)
                </small>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleUploadReceptionPhoto}
                  disabled={processingPhoto}
                  style={{ display: 'none' }}
                />
              </label>
            </div>
          )}
        </div>
      </div>

      {/* Cabecera de Componentes Dinámicos */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '16px',
          padding: '12px 16px',
          background: '#f8fafc',
          borderRadius: '8px',
          border: '1px solid #e2e8f0',
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: '17px', color: '#0f172a' }}>
            5. Componentes evaluados ({comps.length})
          </h2>
          <small style={{ color: '#64748b' }}>
            Arquitectura: {current.tipoCilindro || 'Pendiente de clasificar'} · Lista dinámica de
            piezas inspeccionadas
          </small>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            flexWrap: 'wrap',
            minWidth: 0,
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              borderRadius: '6px',
              overflow: 'hidden',
              border: '1px solid #cbd5e1',
              background: '#ffffff',
            }}
          >
            <button
              type="button"
              style={{
                fontSize: '12px',
                padding: '6px 12px',
                border: 'none',
                cursor: 'pointer',
                background: viewMode === 'tabs' ? '#0284c7' : '#ffffff',
                color: viewMode === 'tabs' ? '#ffffff' : '#475569',
                fontWeight: viewMode === 'tabs' ? 600 : 400,
              }}
              onClick={() => setViewMode('tabs')}
              title="Ver pieza por pieza en pestañas ergonómicas"
            >
              Pestañas
            </button>
            <button
              type="button"
              style={{
                fontSize: '12px',
                padding: '6px 12px',
                border: 'none',
                cursor: 'pointer',
                background: viewMode === 'all' ? '#0284c7' : '#ffffff',
                color: viewMode === 'all' ? '#ffffff' : '#475569',
                fontWeight: viewMode === 'all' ? 600 : 400,
                borderLeft: '1px solid #cbd5e1',
              }}
              onClick={() => setViewMode('all')}
              title="Ver todas las piezas corridas"
            >
              Ver todas
            </button>
          </div>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            style={{
              background: '#0284c7',
              color: '#ffffff',
              border: 'none',
              padding: '8px 14px',
              borderRadius: '6px',
              fontWeight: 600,
              fontSize: '12px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <Plus size={16} /> Agregar componente del catálogo
          </button>

          <button
            type="button"
            className="primary"
            onClick={() => {
              setBatchPhotoModalInitialFilter('todas');
              setShowBatchPhotoModal(true);
            }}
            style={{
              background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
              color: '#ffffff',
              border: 'none',
              padding: '8px 14px',
              borderRadius: '6px',
              fontWeight: 600,
              fontSize: '12px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: '0 1px 3px rgba(2, 132, 199, 0.3)',
            }}
          >
            <ImageIcon size={16} /> Galería de fotos
            {current.galeriaFotos && current.galeriaFotos.length > 0 && (
              <span
                style={{
                  background: 'rgba(255, 255, 255, 0.25)',
                  padding: '1px 6px',
                  borderRadius: '10px',
                  fontSize: '11px',
                  fontWeight: 700,
                  marginLeft: '2px',
                }}
              >
                {current.galeriaFotos.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {showBatchPhotoModal && (
        <BatchPhotoUploadModal
          current={current}
          initialFilter={batchPhotoModalInitialFilter}
          onClose={() => setShowBatchPhotoModal(false)}
          onApply={(patch) => onUpdate(patch)}
        />
      )}

      {showAddModal && (
        <AddComponentModal onClose={() => setShowAddModal(false)} onAdd={handleAddComponente} />
      )}

      {viewMode === 'tabs' && (
        <div
          className="component-piece-tabs"
          role="tablist"
          aria-label="Componentes inspeccionados"
        >
          {comps.map((c, idx) => {
            const isSelected = c.id === activeCompId;
            const hasValidPhotos = c.fotos.length >= 2;
            return (
              <button
                key={c.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => onSelectCompId(c.id)}
              >
                <span>
                  {c.workAssessment && (
                    <span
                      style={{
                        display: 'inline-block',
                        width: '7px',
                        height: '7px',
                        borderRadius: '50%',
                        background: workAssessmentColors[c.workAssessment],
                        marginRight: '5px',
                        verticalAlign: 'middle',
                      }}
                      title={workAssessmentLabels[c.workAssessment]}
                    />
                  )}
                  5.{idx + 1} {formatComponentLabel(c.tipo, c.posicion)}
                </span>
                <span className={`tab-badge ${hasValidPhotos ? 'badge-ok' : ''}`}>
                  {c.fotos.length} {c.fotos.length === 1 ? 'foto' : 'fotos'}{' '}
                  {hasValidPhotos ? '✓' : ''}
                </span>
              </button>
            );
          })}
          <button
            type="button"
            className="tab-add-btn"
            onClick={() => setShowAddModal(true)}
            title="Agregar nueva pieza del catálogo"
          >
            <Plus size={14} /> Agregar componente
          </button>
        </div>
      )}

      {viewMode === 'tabs' ? (
        activeComp ? (
          <ComponentEditorCard
            key={activeComp.id}
            component={activeComp}
            index={activeCompIndex}
            allComponents={comps}
            isTabMode={true}
            arrangingId={arrangingId}
            arrangement={arrangement}
            processingPhoto={processingPhoto}
            onDuplicate={handleDuplicateComponente}
            onRemove={handleRemoveComponente}
            onArrangePhotos={arrangePhotos}
            onUpdateComponent={updateComponenteEvaluado}
            onUpdatePhoto={updatePhoto}
            onUploadPhoto={handleUploadComponentPhoto}
            onOpenGallery={(compId) => {
              setBatchPhotoModalInitialFilter(compId);
              setShowBatchPhotoModal(true);
            }}
            onSelectComponent={onSelectCompId}
            onOpenAddModal={() => setShowAddModal(true)}
            onGoToDimensions={onGoToDimensions}
          />
        ) : (
          <div
            style={{
              textAlign: 'center',
              padding: '30px',
              color: '#64748b',
              background: '#f8fafc',
              borderRadius: '8px',
              border: '1px dashed #cbd5e1',
            }}
          >
            <p style={{ margin: '0 0 12px 0', fontSize: '14px' }}>
              No hay componentes evaluados registrados.
            </p>
            <button type="button" className="primary" onClick={() => setShowAddModal(true)}>
              <Plus size={16} /> Agregar componente del catálogo
            </button>
          </div>
        )
      ) : (
        comps.map((c, i) => (
          <ComponentEditorCard
            key={c.id}
            component={c}
            index={i}
            allComponents={comps}
            isTabMode={false}
            arrangingId={arrangingId}
            arrangement={arrangement}
            processingPhoto={processingPhoto}
            onDuplicate={handleDuplicateComponente}
            onRemove={handleRemoveComponente}
            onArrangePhotos={arrangePhotos}
            onUpdateComponent={updateComponenteEvaluado}
            onUpdatePhoto={updatePhoto}
            onUploadPhoto={handleUploadComponentPhoto}
            onOpenGallery={(compId) => {
              setBatchPhotoModalInitialFilter(compId);
              setShowBatchPhotoModal(true);
            }}
            onSelectComponent={onSelectCompId}
            onOpenAddModal={() => setShowAddModal(true)}
            onGoToDimensions={onGoToDimensions}
          />
        ))
      )}
    </>
  );
};
