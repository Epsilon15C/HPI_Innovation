import React, { useState, useRef } from 'react';
import {
  Upload,
  Check,
  X,
  ChevronDown,
  ChevronRight,
  Loader2,
  AlertCircle,
  Camera,
  Trash2,
  Filter,
} from 'lucide-react';
import { EvaluatedPhotoItem, ComponenteEvaluado, PhotoItem } from '../types/hpi';
import { uploadProcessedPhoto } from '../services/mediaAssets';
import { formatComponentLabel } from '../utils/hpiRules';

interface PhotoHubManagerProps {
  galeriaFotos: EvaluatedPhotoItem[];
  componentes: ComponenteEvaluado[];
  recepcionFoto: PhotoItem | null;
  onUpdateGaleria: (fotos: EvaluatedPhotoItem[]) => void;
  onUpdateComponenteFotos: (componenteId: string, fotos: PhotoItem[]) => void;
  onSetRecepcionFoto: (foto: PhotoItem | null) => void;
}

export const PhotoHubManager: React.FC<PhotoHubManagerProps> = ({
  galeriaFotos = [],
  componentes,
  recepcionFoto,
  onUpdateGaleria,
  onUpdateComponenteFotos,
  onSetRecepcionFoto,
}) => {
  const [isOpen, setIsOpen] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressText, setProgressText] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [selectedFilter, setSelectedFilter] = useState<string>('todos');
  const [previewPhoto, setPreviewPhoto] = useState<EvaluatedPhotoItem | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Manejador de subida masiva de fotos (WhatsApp o carpeta local)
  const handleBulkUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const fileList = Array.from(files);
    setIsProcessing(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    setProgressText(
      `Optimizando y redimensionando ${fileList.length} fotografías en el navegador...`,
    );

    try {
      // 1. Optimizar y comprimir imágenes en paralelo en el navegador
      const processedItems: EvaluatedPhotoItem[] = [];
      for (let i = 0; i < fileList.length; i++) {
        const file = fileList[i];
        setProgressText(`Procesando foto ${i + 1} de ${fileList.length}: ${file.name}...`);
        const item = await uploadProcessedPhoto(file);
        processedItems.push({
          ...item,
          componenteSugerido: 'Por clasificar',
          zonaDetectada: 'General',
          hallazgosDetectados: [],
          descripcionVisual: file.name,
          asignadoAComponenteId: null,
        });
      }

      // Local manual mode: keep uploads unclassified; no request to a model.
      onUpdateGaleria([...galeriaFotos, ...processedItems]);
      setSuccessMessage(
        `${processedItems.length} fotos cargadas. Selecciona su componente manualmente.`,
      );
      setTimeout(() => setSuccessMessage(null), 5000);
    } catch (err: any) {
      console.error('Error en carga masiva de fotos:', err);
      setErrorMessage(err?.message || 'Error al cargar las fotografías.');
    } finally {
      setIsProcessing(false);
      setProgressText('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Asignar o desasignar una foto específica manualmente a un componente
  const handleToggleAsignacion = (foto: EvaluatedPhotoItem, componenteId: string | null) => {
    const nuevaGaleria = galeriaFotos.map((f) => {
      if (f.id === foto.id) {
        return { ...f, asignadoAComponenteId: componenteId };
      }
      return f;
    });

    // Si se asigna a un componente, añadir a sus fotos
    const photoRef: PhotoItem = {
      id: foto.id,
      nombre: foto.nombre,
      dataUrl: foto.dataUrl,
      ...(foto.assetId ? { assetId: foto.assetId } : {}),
      ...(foto.sha256 ? { sha256: foto.sha256 } : {}),
      ...(foto.mimeType ? { mimeType: foto.mimeType } : {}),
      ...(foto.size ? { size: foto.size } : {}),
      ...(foto.rotation !== undefined ? { rotation: foto.rotation } : {}),
      ...(foto.orientationMode ? { orientationMode: foto.orientationMode } : {}),
      ...(foto.naturalWidth ? { naturalWidth: foto.naturalWidth } : {}),
      ...(foto.naturalHeight ? { naturalHeight: foto.naturalHeight } : {}),
    };
    if (componenteId && componenteId !== 'recepcion') {
      const comp = componentes.find((c) => c.id === componenteId);
      if (comp && !comp.fotos.some((f) => f.id === foto.id)) {
        onUpdateComponenteFotos(comp.id, [...comp.fotos, photoRef]);
      }
    } else if (componenteId === 'recepcion') {
      onSetRecepcionFoto(photoRef);
    } else if (!componenteId && foto.asignadoAComponenteId) {
      // Retirar del componente anterior
      if (foto.asignadoAComponenteId === 'recepcion') {
        onSetRecepcionFoto(null);
      } else {
        const comp = componentes.find((c) => c.id === foto.asignadoAComponenteId);
        if (comp) {
          onUpdateComponenteFotos(
            comp.id,
            comp.fotos.filter((f) => f.id !== foto.id),
          );
        }
      }
    }

    onUpdateGaleria(nuevaGaleria);
  };

  const handleEliminarFotoDeGaleria = (fotoId: string) => {
    const foto = galeriaFotos.find((f) => f.id === fotoId);
    if (!foto) return;

    if (foto.asignadoAComponenteId) {
      handleToggleAsignacion(foto, null);
    }

    onUpdateGaleria(galeriaFotos.filter((f) => f.id !== fotoId));
  };

  // Filtros dinámicos
  const categoriasFiltro = React.useMemo(() => {
    const counts: Record<string, number> = { todos: galeriaFotos.length, sin_asignar: 0 };
    galeriaFotos.forEach((f) => {
      if (!f.asignadoAComponenteId) counts['sin_asignar'] = (counts['sin_asignar'] || 0) + 1;
      const comp = f.componenteSugerido || 'Otro';
      counts[comp] = (counts[comp] || 0) + 1;
    });
    return counts;
  }, [galeriaFotos]);

  const fotosFiltradas = React.useMemo(() => {
    if (selectedFilter === 'todos') return galeriaFotos;
    if (selectedFilter === 'sin_asignar')
      return galeriaFotos.filter((f) => !f.asignadoAComponenteId);
    return galeriaFotos.filter((f) => f.componenteSugerido === selectedFilter);
  }, [galeriaFotos, selectedFilter]);

  const totalAsignadas = galeriaFotos.filter((f) => f.asignadoAComponenteId).length;

  return (
    <div
      style={{
        background: '#ffffff',
        border: '1px solid #bae6fd',
        borderRadius: '8px',
        marginBottom: '20px',
        boxShadow: '0 2px 6px rgba(2, 132, 199, 0.08)',
        overflow: 'hidden',
      }}
    >
      {/* Cabecera del Gestor de Fotos */}
      <div
        onClick={() => setIsOpen(!isOpen)}
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '12px 16px',
          background: 'linear-gradient(90deg, #f0f9ff 0%, #e0f2fe 100%)',
          cursor: 'pointer',
          userSelect: 'none',
          borderBottom: isOpen ? '1px solid #bae6fd' : 'none',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {isOpen ? (
            <ChevronDown size={20} color="#0284c7" />
          ) : (
            <ChevronRight size={20} color="#0284c7" />
          )}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '15px', fontWeight: 700, color: '#0369a1' }}>
                Bandeja de Fotografías de la Orden (Carga Masiva WhatsApp)
              </span>
              <span
                style={{
                  fontSize: '11px',
                  background: '#0284c7',
                  color: '#ffffff',
                  padding: '2px 8px',
                  borderRadius: '12px',
                  fontWeight: 600,
                }}
              >
                Asignación manual
              </span>
            </div>
            <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
              {galeriaFotos.length === 0
                ? 'Carga fotos y selecciona el componente de cada una'
                : `${galeriaFotos.length} fotos cargadas (${totalAsignadas} asignadas a componentes, ${galeriaFotos.length - totalAsignadas} disponibles)`}
            </div>
          </div>
        </div>

        <div
          style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
          onClick={(e) => e.stopPropagation()}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            style={{ display: 'none' }}
            onChange={handleBulkUpload}
            disabled={isProcessing}
          />
          <button
            type="button"
            className="btn btn-primary"
            style={{
              fontSize: '12px',
              padding: '6px 12px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
            onClick={() => fileInputRef.current?.click()}
            disabled={isProcessing}
          >
            <Upload size={14} /> Subir Fotos de WhatsApp ({galeriaFotos.length})
          </button>
        </div>
      </div>

      {/* Contenido desplegable */}
      {isOpen && (
        <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {/* Mensajes de Estado */}
          {isProcessing && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                background: '#f0f9ff',
                border: '1px solid #7dd3fc',
                padding: '10px 14px',
                borderRadius: '6px',
                color: '#0369a1',
                fontSize: '13px',
              }}
            >
              <Loader2 size={18} className="animate-spin" />
              <span>{progressText}</span>
            </div>
          )}

          {errorMessage && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                background: '#fef2f2',
                border: '1px solid #fecaca',
                padding: '8px 12px',
                borderRadius: '6px',
                color: '#b91c1c',
                fontSize: '13px',
              }}
            >
              <AlertCircle size={16} />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                background: '#f0fdf4',
                border: '1px solid #bbf7d0',
                padding: '8px 12px',
                borderRadius: '6px',
                color: '#15803d',
                fontSize: '13px',
              }}
            >
              <Check size={16} />
              <span>{successMessage}</span>
            </div>
          )}

          {/* Barra de Acciones y Filtros */}
          {galeriaFotos.length > 0 && (
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '10px',
              }}
            >
              {/* Filtros por componente */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
                <span
                  style={{
                    fontSize: '12px',
                    color: '#64748b',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <Filter size={13} /> Filtrar:
                </span>
                {Object.entries(categoriasFiltro).map(([cat, count]) => {
                  if (count === 0 && cat !== 'todos') return null;
                  const label =
                    cat === 'todos'
                      ? `Todas (${count})`
                      : cat === 'sin_asignar'
                        ? `Sin Asignar (${count})`
                        : `${cat} (${count})`;
                  const isActive = selectedFilter === cat;

                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedFilter(cat)}
                      style={{
                        padding: '3px 9px',
                        fontSize: '11px',
                        borderRadius: '12px',
                        border: 'none',
                        cursor: 'pointer',
                        fontWeight: isActive ? 700 : 500,
                        background: isActive ? '#0284c7' : '#f1f5f9',
                        color: isActive ? '#ffffff' : '#334155',
                      }}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              {/* Botón de Auto-Distribución con IA */}
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  className="outline"
                  style={{
                    fontSize: '11px',
                    padding: '6px 10px',
                    color: '#b91c1c',
                    borderColor: '#fca5a5',
                  }}
                  onClick={() => {
                    if (
                      window.confirm(
                        '¿Deseas vaciar la bandeja de fotos? (Las fotos ya asignadas a componentes se mantendrán).',
                      )
                    ) {
                      onUpdateGaleria([]);
                    }
                  }}
                >
                  <Trash2 size={13} /> Vaciar Bandeja
                </button>
              </div>
            </div>
          )}

          {/* Grilla de Fotografías */}
          {fotosFiltradas.length > 0 ? (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
                gap: '12px',
                maxHeight: '480px',
                overflowY: 'auto',
                padding: '4px',
              }}
            >
              {fotosFiltradas.map((f) => {
                const componenteAsignado = componentes.find(
                  (c) => c.id === f.asignadoAComponenteId,
                );
                const esCaratula =
                  f.asignadoAComponenteId === 'recepcion' || recepcionFoto?.id === f.id;

                return (
                  <div
                    key={f.id}
                    style={{
                      border: f.esEvidenciaDeHallazgo ? '2px solid #0284c7' : '1px solid #e2e8f0',
                      borderRadius: '8px',
                      overflow: 'hidden',
                      background: '#ffffff',
                      display: 'flex',
                      flexDirection: 'column',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
                      position: 'relative',
                    }}
                  >
                    {/* Badge de Evidencia de Daño */}
                    {f.esEvidenciaDeHallazgo && (
                      <div
                        style={{
                          position: 'absolute',
                          top: '6px',
                          left: '6px',
                          background: '#0284c7',
                          color: '#ffffff',
                          fontSize: '9px',
                          fontWeight: 700,
                          padding: '2px 6px',
                          borderRadius: '4px',
                          zIndex: 2,
                          boxShadow: '0 1px 2px rgba(0,0,0,0.2)',
                        }}
                      >
                        🎯 Evidencia de Daño
                      </div>
                    )}

                    {/* Botón de eliminar foto de la bandeja */}
                    <button
                      type="button"
                      onClick={() => handleEliminarFotoDeGaleria(f.id)}
                      style={{
                        position: 'absolute',
                        top: '6px',
                        right: '6px',
                        background: 'rgba(0,0,0,0.6)',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '50%',
                        width: '22px',
                        height: '22px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        zIndex: 2,
                      }}
                      title="Eliminar de la galería"
                    >
                      <X size={12} />
                    </button>

                    {/* Imagen miniatura */}
                    <div
                      onClick={() => setPreviewPhoto(f)}
                      style={{
                        height: '120px',
                        background: '#f8fafc',
                        cursor: 'zoom-in',
                        overflow: 'hidden',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <img
                        src={f.dataUrl}
                        alt={f.nombre}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    </div>

                    {/* Ficha técnica del componente */}
                    <div
                      style={{
                        padding: '8px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '4px',
                        flex: 1,
                        fontSize: '11px',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                        }}
                      >
                        <span style={{ fontWeight: 700, color: '#0369a1' }}>
                          {f.componenteSugerido || 'Componente'}
                        </span>
                        {f.confianza && (
                          <span style={{ fontSize: '9px', color: '#64748b' }}>
                            {f.confianza === 'alta' ? '● Alta conf.' : '○ Media'}
                          </span>
                        )}
                      </div>

                      <div
                        style={{
                          color: '#475569',
                          fontSize: '10px',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                        title={f.zonaDetectada}
                      >
                        {f.zonaDetectada || 'Zona general'}
                      </div>

                      {f.hallazgosDetectados && f.hallazgosDetectados.length > 0 && (
                        <div
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            gap: '2px',
                            marginTop: '2px',
                          }}
                        >
                          {f.hallazgosDetectados.slice(0, 2).map((h, i) => (
                            <span
                              key={i}
                              style={{
                                background: '#fef3c7',
                                color: '#92400e',
                                fontSize: '9px',
                                padding: '1px 4px',
                                borderRadius: '3px',
                              }}
                            >
                              {h}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Estado de Asignación */}
                      <div
                        style={{
                          marginTop: 'auto',
                          paddingTop: '6px',
                          borderTop: '1px solid #f1f5f9',
                        }}
                      >
                        {esCaratula ? (
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                            }}
                          >
                            <span style={{ color: '#15803d', fontWeight: 600, fontSize: '10px' }}>
                              ✓ Carátula
                            </span>
                            <button
                              type="button"
                              className="outline"
                              style={{ padding: '2px 5px', fontSize: '9px' }}
                              onClick={() => handleToggleAsignacion(f, null)}
                            >
                              Liberar
                            </button>
                          </div>
                        ) : componenteAsignado ? (
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                            }}
                          >
                            <span
                              style={{
                                color: '#15803d',
                                fontWeight: 600,
                                fontSize: '10px',
                                textOverflow: 'ellipsis',
                                overflow: 'hidden',
                                whiteSpace: 'nowrap',
                                maxWidth: '100px',
                              }}
                              title={componenteAsignado.tipo}
                            >
                              ✓ {componenteAsignado.tipo}
                            </span>
                            <button
                              type="button"
                              className="outline"
                              style={{ padding: '2px 5px', fontSize: '9px' }}
                              onClick={() => handleToggleAsignacion(f, null)}
                            >
                              Liberar
                            </button>
                          </div>
                        ) : (
                          <select
                            value=""
                            onChange={(e) => handleToggleAsignacion(f, e.target.value)}
                            style={{
                              width: '100%',
                              fontSize: '10px',
                              padding: '3px 4px',
                              borderRadius: '4px',
                              borderColor: '#cbd5e1',
                            }}
                          >
                            <option value="">+ Asignar a...</option>
                            <option value="recepcion">Carátula de Recepción</option>
                            {componentes.map((c, i) => (
                              <option key={c.id} value={c.id}>
                                5.{i + 1} {formatComponentLabel(c.tipo, c.posicion)}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : galeriaFotos.length === 0 ? (
            /* Estado vacío / Dropzone */
            <div
              onClick={() => fileInputRef.current?.click()}
              style={{
                border: '2px dashed #93c5fd',
                borderRadius: '8px',
                padding: '30px 20px',
                textAlign: 'center',
                background: '#f8fafc',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
            >
              <div
                style={{
                  display: 'inline-flex',
                  padding: '12px',
                  background: '#e0f2fe',
                  borderRadius: '50%',
                  color: '#0284c7',
                  marginBottom: '10px',
                }}
              >
                <Camera size={28} />
              </div>
              <h4 style={{ margin: '0 0 6px 0', fontSize: '15px', color: '#0f172a' }}>
                Carga de Fotos en Lote (WhatsApp o Desarme)
              </h4>
              <p style={{ margin: 0, fontSize: '13px', color: '#64748b' }}>
                Arrastra aquí las 20 a 40 fotos del desarme descargadas de WhatsApp o haz clic para
                seleccionarlas de una sola vez.
              </p>
              <div
                style={{ marginTop: '10px', fontSize: '11px', color: '#0284c7', fontWeight: 600 }}
              >
                Las imágenes quedan sin clasificar hasta tu revisión.
              </div>
            </div>
          ) : (
            <div
              style={{ padding: '20px', textAlign: 'center', color: '#64748b', fontSize: '13px' }}
            >
              No hay fotos para el filtro seleccionado "{selectedFilter}".
            </div>
          )}
        </div>
      )}

      {/* Modal Zoom Preview */}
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
            zIndex: 9999,
            padding: '20px',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#ffffff',
              borderRadius: '8px',
              maxWidth: '800px',
              width: '100%',
              overflow: 'hidden',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '12px 16px',
                background: '#f8fafc',
                borderBottom: '1px solid #e2e8f0',
              }}
            >
              <div>
                <strong style={{ color: '#0369a1', fontSize: '14px' }}>
                  {previewPhoto.componenteSugerido || 'Componente'} · {previewPhoto.zonaDetectada}
                </strong>
                <div style={{ fontSize: '11px', color: '#64748b' }}>{previewPhoto.nombre}</div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewPhoto(null)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#64748b',
                }}
              >
                <X size={20} />
              </button>
            </div>

            <div
              style={{
                maxHeight: '70vh',
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: '#0f172a',
              }}
            >
              <img
                src={previewPhoto.dataUrl}
                alt={previewPhoto.nombre}
                style={{ maxWidth: '100%', maxHeight: '70vh', objectFit: 'contain' }}
              />
            </div>

            <div
              style={{
                padding: '12px 16px',
                fontSize: '12px',
                background: '#ffffff',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div>
                <div style={{ fontWeight: 600, color: '#334155' }}>
                  Descripción técnica detectada:
                </div>
                <div style={{ color: '#64748b' }}>
                  {previewPhoto.descripcionVisual || 'Sin descripción'}
                </div>
              </div>

              {previewPhoto.hallazgosDetectados && previewPhoto.hallazgosDetectados.length > 0 && (
                <div style={{ display: 'flex', gap: '4px' }}>
                  {previewPhoto.hallazgosDetectados.map((h, i) => (
                    <span
                      key={i}
                      style={{
                        background: '#fef3c7',
                        color: '#92400e',
                        fontSize: '11px',
                        padding: '2px 8px',
                        borderRadius: '4px',
                        fontWeight: 600,
                      }}
                    >
                      {h}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
