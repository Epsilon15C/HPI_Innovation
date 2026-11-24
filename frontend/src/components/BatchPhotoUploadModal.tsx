import React, { useState, useRef, useMemo } from 'react';
import { DialogFrame } from './DialogFrame';
import {
  Images,
  Upload,
  Trash2,
  Check,
  RefreshCw,
  X,
  AlertCircle,
  Filter,
  Eye,
} from 'lucide-react';
import type { Evaluation, ComponenteEvaluado, EvaluatedPhotoItem, PhotoItem } from '../types/hpi';
import { uploadProcessedPhoto } from '../services/mediaAssets';
import { formatComponentLabel } from '../utils/hpiRules';

interface StagedPhoto {
  id: string;
  name: string;
  dataUrl: string;
  assetId?: string;
  sha256?: string;
  mimeType?: string;
  size?: number;
  targetComponent: string; // '' = sin asignar, 'recepcion', comp.id, o key de creación ('camisa', etc.)
  label: string;
  confidence?: number;
  reason?: string;
  naturalWidth?: number;
  naturalHeight?: number;
  rotation?: 0 | 90 | 180 | 270;
}

interface BatchPhotoUploadModalProps {
  current: Evaluation;
  initialFilter?: string;
  onClose: () => void;
  onApply: (patch: Partial<Evaluation>) => void;
}

const STANDARD_TARGETS = [
  { key: 'recepcion', label: '4. Recepción (Llegada a taller)' },
  { key: 'camisa', label: '5. Cilindro / camisa' },
  { key: 'vastago', label: '5. Vástago' },
  { key: 'tapa', label: '5. Tapa principal' },
  { key: 'piston', label: '5. Pistón' },
  { key: 'repuestos', label: '5. Sellos y repuestos' },
];

export const BatchPhotoUploadModal: React.FC<BatchPhotoUploadModalProps> = ({
  current,
  initialFilter,
  onClose,
  onApply,
}) => {
  const existingComps = current.componentesEvaluados || [];

  // Inicializar fotos desde galeriaFotos o desde fotos ya asignadas en el informe
  const [photos, setPhotos] = useState<StagedPhoto[]>(() => {
    const list: StagedPhoto[] = [];
    const seenIds = new Set<string>();

    // 1. Fotos de galeriaFotos persistidas en la evaluación
    (current.galeriaFotos || []).forEach((gf) => {
      seenIds.add(gf.id);
      list.push({
        id: gf.id,
        name: gf.nombre || 'Fotografía',
        dataUrl: gf.dataUrl,
        assetId: gf.assetId,
        sha256: gf.sha256,
        mimeType: gf.mimeType,
        size: gf.size,
        targetComponent: gf.asignadoAComponenteId || '',
        label: gf.componenteSugerido || '',
        naturalWidth: gf.naturalWidth,
        naturalHeight: gf.naturalHeight,
        rotation: gf.rotation,
      });
    });

    // 2. Foto de recepción si no está ya en la lista
    if (current.recepcionFoto && !seenIds.has(current.recepcionFoto.id)) {
      seenIds.add(current.recepcionFoto.id);
      list.push({
        id: current.recepcionFoto.id,
        name: current.recepcionFoto.nombre || 'Foto de recepción',
        dataUrl: current.recepcionFoto.dataUrl,
        assetId: current.recepcionFoto.assetId,
        sha256: current.recepcionFoto.sha256,
        mimeType: current.recepcionFoto.mimeType,
        size: current.recepcionFoto.size,
        targetComponent: 'recepcion',
        label: 'Recepción',
        naturalWidth: current.recepcionFoto.naturalWidth,
        naturalHeight: current.recepcionFoto.naturalHeight,
        rotation: current.recepcionFoto.rotation,
      });
    }

    // 3. Fotos de componentes evaluados si no están en la lista
    existingComps.forEach((c) => {
      (c.fotos || []).forEach((f) => {
        if (!seenIds.has(f.id)) {
          seenIds.add(f.id);
          list.push({
            id: f.id,
            name: f.nombre || c.tipo,
            dataUrl: f.dataUrl,
            assetId: f.assetId,
            sha256: f.sha256,
            mimeType: f.mimeType,
            size: f.size,
            targetComponent: c.id,
            label: c.tipo,
            naturalWidth: f.naturalWidth,
            naturalHeight: f.naturalHeight,
            rotation: f.rotation,
          });
        }
      });
    });

    return list;
  });

  const [activeFilter, setActiveFilter] = useState<string>(initialFilter || 'todas');
  const [processingFiles, setProcessingFiles] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewPhoto, setPreviewPhoto] = useState<StagedPhoto | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Manejo de carga de archivos nuevos
  const handleFiles = async (files: FileList | null) => {
    if (!files || !files.length) return;
    setError(null);
    setProcessingFiles(true);

    const defaultTarget =
      activeFilter && activeFilter !== 'todas' && activeFilter !== 'sin_asignar'
        ? activeFilter
        : '';
    const defaultLabel = defaultTarget
      ? defaultTarget === 'recepcion'
        ? 'Recepción'
        : existingComps.find((c) => c.id === defaultTarget)?.tipo || 'Asignada'
      : 'Sin asignar';

    try {
      const validFiles = Array.from(files).filter(
        (f) => f.type.startsWith('image/') || /\.(jpe?g|png|webp|avif)$/i.test(f.name),
      );

      const processed = await Promise.all(
        validFiles.map(async (file, index) => {
          try {
            const photoItem = await uploadProcessedPhoto(file);
            return {
              id: `gal-${Date.now()}-${index}-${Math.random().toString(36).substring(2, 6)}`,
              name: file.name,
              dataUrl: photoItem.dataUrl,
              assetId: photoItem.assetId,
              sha256: photoItem.sha256,
              mimeType: photoItem.mimeType,
              size: photoItem.size,
              targetComponent: defaultTarget,
              label: defaultLabel,
              naturalWidth: photoItem.naturalWidth,
              naturalHeight: photoItem.naturalHeight,
              rotation: photoItem.rotation,
            } as StagedPhoto;
          } catch (e) {
            console.warn('No se pudo procesar archivo:', file.name, e);
            return null;
          }
        }),
      );

      const validPhotos = processed.filter(Boolean) as StagedPhoto[];
      setPhotos((prev) => [...prev, ...validPhotos]);
    } finally {
      setProcessingFiles(false);
    }
  };

  // Guardar y sincronizar con el informe de forma persistente
  const handleSaveAndSync = () => {
    const toPhotoItem = (p: StagedPhoto): PhotoItem => ({
      id: p.id,
      nombre: p.name,
      dataUrl: p.dataUrl,
      ...(p.assetId ? { assetId: p.assetId } : {}),
      ...(p.sha256 ? { sha256: p.sha256 } : {}),
      ...(p.mimeType ? { mimeType: p.mimeType } : {}),
      ...(p.size ? { size: p.size } : {}),
      naturalWidth: p.naturalWidth,
      naturalHeight: p.naturalHeight,
      orientationMode: 'auto',
      rotation: p.rotation,
    });

    // 1. Preparar galeriaFotos completa
    const updatedGaleria: EvaluatedPhotoItem[] = photos.map((p) => {
      const existingGf = (current.galeriaFotos || []).find((g) => g.id === p.id);
      return {
        id: p.id,
        nombre: p.name,
        dataUrl: p.dataUrl,
        ...(p.assetId || existingGf?.assetId ? { assetId: p.assetId || existingGf?.assetId } : {}),
        ...(p.sha256 || existingGf?.sha256 ? { sha256: p.sha256 || existingGf?.sha256 } : {}),
        ...(p.mimeType || existingGf?.mimeType
          ? { mimeType: p.mimeType || existingGf?.mimeType }
          : {}),
        ...(p.size || existingGf?.size ? { size: p.size || existingGf?.size } : {}),
        naturalWidth: p.naturalWidth ?? existingGf?.naturalWidth,
        naturalHeight: p.naturalHeight ?? existingGf?.naturalHeight,
        orientationMode: existingGf?.orientationMode || 'auto',
        rotation: p.rotation ?? existingGf?.rotation ?? 0,
        asignadoAComponenteId: p.targetComponent || null,
        componenteSugerido: p.label,
      };
    });

    // 2. Sincronizar recepción
    const recepcionPhoto = photos.find((p) => p.targetComponent === 'recepcion');
    const updatedRecepcion: PhotoItem | null = recepcionPhoto
      ? toPhotoItem(recepcionPhoto)
      : current.recepcionFoto || null;

    // 3. Sincronizar componentes existentes con sus fotos asignadas
    let updatedComps: ComponenteEvaluado[] = existingComps.map((comp) => {
      const assigned = photos.filter((p) => p.targetComponent === comp.id);
      return {
        ...comp,
        fotos: assigned.map(toPhotoItem),
      };
    });

    // 4. Crear piezas nuevas si se seleccionó "+ Crear [Pieza]"
    const newComponentKeys = ['camisa', 'vastago', 'tapa', 'piston', 'repuestos'];
    for (const key of newComponentKeys) {
      const photosForNewComp = photos.filter((p) => p.targetComponent === key);
      if (photosForNewComp.length > 0) {
        const targetDef = STANDARD_TARGETS.find((t) => t.key === key);
        const compName = targetDef ? targetDef.label.replace(/^5\.\s*/, '') : key;
        const newComp: ComponenteEvaluado = {
          id: `comp-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          tipo: compName,
          categoria: key === 'repuestos' ? 'Sellado' : 'Principales',
          fotos: photosForNewComp.map(toPhotoItem),
          comentario: '',
          recomendacion: '',
        };
        updatedComps.push(newComp);

        // Actualizar referencia en la galería guardada
        photosForNewComp.forEach((p) => {
          const gf = updatedGaleria.find((g) => g.id === p.id);
          if (gf) gf.asignadoAComponenteId = newComp.id;
        });
      }
    }

    onApply({
      galeriaFotos: updatedGaleria,
      recepcionFoto: updatedRecepcion,
      componentesEvaluados: updatedComps,
    });
    onClose();
  };

  // Contadores y filtros
  const unassignedCount = useMemo(() => photos.filter((p) => !p.targetComponent).length, [photos]);
  const receptionCount = useMemo(
    () => photos.filter((p) => p.targetComponent === 'recepcion').length,
    [photos],
  );
  const assignedCount = photos.length - unassignedCount;

  const filteredPhotos = useMemo(() => {
    if (activeFilter === 'todas') return photos;
    if (activeFilter === 'sin_asignar') return photos.filter((p) => !p.targetComponent);
    if (activeFilter === 'recepcion')
      return photos.filter((p) => p.targetComponent === 'recepcion');
    return photos.filter((p) => p.targetComponent === activeFilter);
  }, [photos, activeFilter]);

  // Obtener nombre para mostrar en badge
  const getAssignmentBadge = (target: string) => {
    if (!target)
      return { label: 'Sin asignar', bg: '#fef3c7', color: '#92400e', border: '#fde68a' };
    if (target === 'recepcion')
      return { label: '4. Recepción', bg: '#e0f2fe', color: '#0369a1', border: '#bae6fd' };
    const comp = existingComps.find((c) => c.id === target);
    if (comp)
      return {
        label: `5. ${formatComponentLabel(comp.tipo, comp.posicion)}`,
        bg: '#dcfce7',
        color: '#166534',
        border: '#bbf7d0',
      };
    const std = STANDARD_TARGETS.find((s) => s.key === target);
    if (std) return { label: std.label, bg: '#f1f5f9', color: '#334155', border: '#cbd5e1' };
    return { label: 'Asignada', bg: '#dcfce7', color: '#166534', border: '#bbf7d0' };
  };

  return (
    <DialogFrame label="Galería de fotos de la orden" onClose={onClose}>
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: '960px',
          width: '94vw',
          height: '90vh',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          padding: '18px 22px 14px 22px',
          borderRadius: '14px',
          background: '#ffffff',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          overflow: 'hidden',
        }}
      >
        {/* Cabecera */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            marginBottom: '12px',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '10px',
                background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Images size={22} />
            </div>
            <div>
              <h3
                style={{ margin: '0 0 2px 0', fontSize: '18px', fontWeight: 700, color: '#0f172a' }}
              >
                {existingComps.find((c) => c.id === activeFilter)
                  ? `Galería de fotos · ${formatComponentLabel(
                      existingComps.find((c) => c.id === activeFilter)!.tipo,
                      existingComps.find((c) => c.id === activeFilter)!.posicion,
                    )}`
                  : activeFilter === 'recepcion'
                    ? 'Galería de fotos · Recepción'
                    : activeFilter === 'sin_asignar'
                      ? 'Galería de fotos · Sin asignar'
                      : 'Galería de fotos de la orden'}
              </h3>
              <p style={{ margin: 0, fontSize: '12.5px', color: '#64748b' }}>
                Banco central de fotografías. Puedes subir fotos, consultar la galería completa y
                asignar o mover piezas cuando desees.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: '#94a3b8',
              padding: '4px',
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Barra de Acciones y Carga */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '10px',
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            padding: '8px 12px',
            borderRadius: '10px',
            marginBottom: '10px',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <input
              type="file"
              ref={fileInputRef}
              multiple
              accept="image/*"
              style={{ display: 'none' }}
              onChange={(e) => {
                handleFiles(e.target.files);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              className="primary"
              onClick={() => fileInputRef.current?.click()}
              disabled={processingFiles}
              style={{
                background: '#0284c7',
                color: '#ffffff',
                border: 'none',
                borderRadius: '6px',
                padding: '7px 12px',
                fontSize: '12px',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                cursor: 'pointer',
              }}
            >
              <Upload size={14} /> Subir más fotos
            </button>
          </div>

          <div
            style={{
              fontSize: '12px',
              color: '#64748b',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
            }}
          >
            <span>
              <strong>{photos.length}</strong> fotos en galería
            </span>
            <span>•</span>
            <span style={{ color: '#166534' }}>
              <strong>{assignedCount}</strong> asignadas
            </span>
            {unassignedCount > 0 && (
              <>
                <span>•</span>
                <span style={{ color: '#b45309', fontWeight: 600 }}>
                  <strong>{unassignedCount}</strong> sin asignar
                </span>
              </>
            )}
          </div>
        </div>

        {/* Barra de Filtros */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            overflowX: 'auto',
            paddingBottom: '8px',
            marginBottom: '10px',
            borderBottom: '1px solid #f1f5f9',
            flexShrink: 0,
          }}
        >
          <span
            style={{
              fontSize: '11px',
              fontWeight: 600,
              color: '#64748b',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              marginRight: '4px',
            }}
          >
            <Filter size={12} /> Filtrar:
          </span>

          <button
            type="button"
            onClick={() => setActiveFilter('todas')}
            style={{
              padding: '4px 10px',
              borderRadius: '20px',
              fontSize: '11px',
              fontWeight: 600,
              border: activeFilter === 'todas' ? '1px solid #0284c7' : '1px solid #e2e8f0',
              background: activeFilter === 'todas' ? '#e0f2fe' : '#ffffff',
              color: activeFilter === 'todas' ? '#0369a1' : '#64748b',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            Todas ({photos.length})
          </button>

          {unassignedCount > 0 && (
            <button
              type="button"
              onClick={() => setActiveFilter('sin_asignar')}
              style={{
                padding: '4px 10px',
                borderRadius: '20px',
                fontSize: '11px',
                fontWeight: 600,
                border: activeFilter === 'sin_asignar' ? '1px solid #f59e0b' : '1px solid #fde68a',
                background: activeFilter === 'sin_asignar' ? '#fef3c7' : '#fffbeb',
                color: '#b45309',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              Sin asignar ({unassignedCount})
            </button>
          )}

          {receptionCount > 0 && (
            <button
              type="button"
              onClick={() => setActiveFilter('recepcion')}
              style={{
                padding: '4px 10px',
                borderRadius: '20px',
                fontSize: '11px',
                fontWeight: 600,
                border: activeFilter === 'recepcion' ? '1px solid #0284c7' : '1px solid #e2e8f0',
                background: activeFilter === 'recepcion' ? '#e0f2fe' : '#ffffff',
                color: activeFilter === 'recepcion' ? '#0369a1' : '#64748b',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              4. Recepción ({receptionCount})
            </button>
          )}

          {existingComps.map((comp) => {
            const count = photos.filter((p) => p.targetComponent === comp.id).length;
            const isAct = activeFilter === comp.id;
            return (
              <button
                key={comp.id}
                type="button"
                onClick={() => setActiveFilter(comp.id)}
                style={{
                  padding: '4px 10px',
                  borderRadius: '20px',
                  fontSize: '11px',
                  fontWeight: 600,
                  border: isAct ? '1px solid #059669' : '1px solid #e2e8f0',
                  background: isAct ? '#dcfce7' : '#ffffff',
                  color: isAct ? '#166534' : '#64748b',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                5. {formatComponentLabel(comp.tipo, comp.posicion)} ({count})
              </button>
            );
          })}
        </div>

        {/* Mensajes de aviso */}
        {processingFiles && (
          <div
            style={{
              padding: '8px 12px',
              background: '#eff6ff',
              border: '1px solid #bfdbfe',
              borderRadius: '6px',
              color: '#1d4ed8',
              fontSize: '12px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              marginBottom: '10px',
            }}
          >
            <RefreshCw size={14} className="spin" />
            <span>Optimizando fotografías seleccionadas...</span>
          </div>
        )}

        {error && (
          <div
            style={{
              padding: '8px 12px',
              background: '#fee2e2',
              border: '1px solid #fca5a5',
              borderRadius: '6px',
              color: '#b91c1c',
              fontSize: '12px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              marginBottom: '10px',
            }}
          >
            <AlertCircle size={14} />
            <span>{error}</span>
          </div>
        )}

        {/* Cuadrícula de Fotos de la Galería */}
        <div
          style={{
            flex: '1 1 0',
            minHeight: 0,
            overflowY: 'auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
            gridAutoRows: 'max-content',
            gap: '14px',
            padding: '4px 4px 14px 2px',
            alignContent: 'start',
          }}
        >
          {filteredPhotos.length === 0 ? (
            <div
              style={{
                gridColumn: '1 / -1',
                textAlign: 'center',
                padding: '40px 20px',
                color: '#64748b',
                border: '2px dashed #cbd5e1',
                borderRadius: '10px',
              }}
            >
              <Images
                size={40}
                color="#94a3b8"
                style={{ margin: '0 auto 10px auto', display: 'block' }}
              />
              <div style={{ fontSize: '14px', fontWeight: 600, color: '#334155' }}>
                {photos.length === 0
                  ? 'No hay fotos en la galería de esta orden'
                  : 'No hay fotos con el filtro seleccionado'}
              </div>
              <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>
                {photos.length === 0
                  ? 'Haz clic en "Subir más fotos" para cargar el lote de fotos de WhatsApp o cámara.'
                  : 'Prueba seleccionando el filtro "Todas" para ver la galería completa.'}
              </div>
            </div>
          ) : (
            filteredPhotos.map((photo) => {
              const badge = getAssignmentBadge(photo.targetComponent);
              return (
                <div
                  key={photo.id}
                  style={{
                    border: '1px solid #cbd5e1',
                    borderRadius: '10px',
                    overflow: 'hidden',
                    background: '#ffffff',
                    display: 'flex',
                    flexDirection: 'column',
                    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
                    minHeight: '225px',
                    flexShrink: 0,
                  }}
                >
                  {/* Miniatura */}
                  <div
                    style={{
                      position: 'relative',
                      height: '135px',
                      flexShrink: 0,
                      background: '#f1f5f9',
                      cursor: 'pointer',
                    }}
                    onClick={() => setPreviewPhoto(photo)}
                    title="Clic para ampliar foto"
                  >
                    <img
                      src={photo.dataUrl}
                      alt={photo.name}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />

                    {/* Botón borrar de galería */}
                    <button
                      type="button"
                      title="Quitar foto de la galería"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPhotos((prev) => prev.filter((p) => p.id !== photo.id));
                      }}
                      style={{
                        position: 'absolute',
                        top: '6px',
                        right: '6px',
                        background: 'rgba(0, 0, 0, 0.65)',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '50%',
                        width: '24px',
                        height: '24px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                      }}
                    >
                      <Trash2 size={12} />
                    </button>

                    {/* Botón ampliar */}
                    <div
                      style={{
                        position: 'absolute',
                        bottom: '6px',
                        right: '6px',
                        background: 'rgba(0, 0, 0, 0.55)',
                        color: '#ffffff',
                        borderRadius: '4px',
                        padding: '2px 5px',
                        display: 'flex',
                        alignItems: 'center',
                        fontSize: '10px',
                      }}
                    >
                      <Eye size={11} />
                    </div>

                    {/* Badge de estado */}
                    <div
                      style={{
                        position: 'absolute',
                        bottom: '6px',
                        left: '6px',
                        background: badge.bg,
                        color: badge.color,
                        border: `1px solid ${badge.border}`,
                        fontSize: '10.5px',
                        fontWeight: 700,
                        padding: '2px 6px',
                        borderRadius: '4px',
                        maxWidth: '140px',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {badge.label}
                    </div>
                  </div>

                  {/* Selector de Destino */}
                  <div
                    style={{
                      padding: '8px 10px 10px 10px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      flex: 1,
                      gap: '6px',
                      background: '#ffffff',
                      minHeight: '75px',
                      flexShrink: 0,
                    }}
                  >
                    <div
                      style={{
                        fontSize: '11px',
                        fontWeight: 500,
                        color: '#475569',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                      title={photo.name}
                    >
                      {photo.name}
                    </div>

                    <select
                      value={photo.targetComponent}
                      onChange={(e) => {
                        const val = e.target.value;
                        setPhotos((prev) =>
                          prev.map((p) => (p.id === photo.id ? { ...p, targetComponent: val } : p)),
                        );
                      }}
                      style={{
                        width: '100%',
                        padding: '6px 8px',
                        borderRadius: '6px',
                        border: '1px solid #cbd5e1',
                        fontSize: '11px',
                        fontWeight: 500,
                        background: photo.targetComponent ? '#f8fafc' : '#fffbeb',
                        color: '#0f172a',
                        cursor: 'pointer',
                      }}
                    >
                      <option value="">-- Sin asignar (en galería) --</option>
                      <optgroup label="Sección 4. Carátula">
                        <option value="recepcion">4. Recepción (Llegada a taller)</option>
                      </optgroup>
                      <optgroup label="Componentes evaluados en el informe">
                        {existingComps.map((c) => (
                          <option key={c.id} value={c.id}>
                            5. {formatComponentLabel(c.tipo, c.posicion)}
                          </option>
                        ))}
                      </optgroup>
                    </select>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Modal de visualización ampliada */}
        {previewPhoto && (
          <div
            onClick={() => setPreviewPhoto(null)}
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(15, 23, 42, 0.85)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 10001,
              padding: '20px',
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                position: 'relative',
                maxWidth: '85vw',
                maxHeight: '85vh',
                background: '#000000',
                borderRadius: '8px',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
              }}
            >
              <img
                src={previewPhoto.dataUrl}
                alt={previewPhoto.name}
                style={{
                  maxWidth: '100%',
                  maxHeight: '75vh',
                  objectFit: 'contain',
                }}
              />
              <div
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  background: '#1e293b',
                  color: '#ffffff',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: '12px',
                }}
              >
                <span>{previewPhoto.name}</span>
                <button
                  type="button"
                  onClick={() => setPreviewPhoto(null)}
                  style={{
                    background: '#334155',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '4px',
                    padding: '4px 8px',
                    cursor: 'pointer',
                  }}
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Pie del Modal */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: '12px',
            paddingTop: '12px',
            borderTop: '1px solid #e2e8f0',
            flexShrink: 0,
          }}
        >
          <div style={{ fontSize: '11.5px', color: '#64748b' }}>
            {unassignedCount > 0 ? (
              <span style={{ color: '#b45309' }}>
                Nota: Las fotos sin asignar permanecerán guardadas en la galería para cuando las
                necesites.
              </span>
            ) : (
              <span>Todas las fotos están asignadas a una sección del informe.</span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              type="button"
              className="outline"
              onClick={onClose}
              style={{
                padding: '8px 14px',
                fontSize: '12.5px',
                cursor: 'pointer',
                borderRadius: '6px',
              }}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="primary"
              onClick={handleSaveAndSync}
              style={{
                background: '#0284c7',
                color: '#ffffff',
                border: 'none',
                padding: '8px 16px',
                fontSize: '12.5px',
                fontWeight: 600,
                borderRadius: '6px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                boxShadow: '0 1px 3px rgba(2, 132, 199, 0.3)',
              }}
            >
              <Check size={15} /> Guardar y sincronizar con informe
            </button>
          </div>
        </div>
      </div>
    </DialogFrame>
  );
};

export default BatchPhotoUploadModal;
