import React, { useEffect, useState, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RotateCw, Play, Pause, AlertCircle, Loader2, Sliders, X } from 'lucide-react';
import { workAssessmentColors, workAssessmentLabels } from '../../../shared/cylinder-viewer';
import {
  dataUriToArrayBuffer,
  detectComponentFamily,
  familyDisplayNames,
  getObjectComponentFamily,
  type CadComponentDetail,
  type CadComponentPhoto,
  type CadHotspot,
  type CadModelStats,
  type CadModelViewerProps,
  type CadRenderMode,
} from './cad/cadModelUtils';
import { LoadedScene, SceneSetup } from './cad/CadSceneCanvas';

export {
  detectComponentFamily,
  familyDisplayNames,
  getObjectComponentFamily,
  type CadComponentDetail,
  type CadComponentPhoto,
  type CadHotspot,
  type CadModelStats,
  type CadModelViewerProps,
  type CadRenderMode,
};

export const CadModelViewer: React.FC<CadModelViewerProps> = ({
  src,
  filename,
  assessments,
  components = [],
  points = [],
  renderMode,
  autoRotate = false,
  onLoaded,
  onError,
  height = '500px',
  showControls = true,
}) => {
  const [gltf, setGltf] = useState<GLTF | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [cameraDistance, setCameraDistance] = useState(6);
  // Default to assessment mode if assessments are provided, otherwise original
  const [activeRenderMode, setActiveRenderMode] = useState<CadRenderMode>(
    renderMode || (assessments && Object.keys(assessments).length > 0 ? 'assessment' : 'original'),
  );
  const [separation, setSeparation] = useState(0); // 0 to 100%
  const [isRotating, setIsRotating] = useState(autoRotate);
  const [cameraView, setCameraView] = useState<'iso' | 'front' | 'side' | 'top'>('iso');
  const [resetCount, setResetCount] = useState(0);
  const [selectedFamily, setSelectedFamily] = useState<string | null>(null);
  const [detectedPartsList, setDetectedPartsList] = useState<string[]>([]);
  const [selectedPhoto, setSelectedPhoto] = useState<CadComponentPhoto | null>(null);

  // Sync prop changes
  useEffect(() => {
    if (renderMode) setActiveRenderMode(renderMode);
  }, [renderMode]);

  useEffect(() => {
    setIsRotating(autoRotate);
  }, [autoRotate]);

  // Load and parse glTF model
  useEffect(() => {
    if (!src) {
      setGltf(null);
      setLoading(false);
      return;
    }

    let isMounted = true;
    setLoading(true);
    setErrorMsg('');

    const loader = new GLTFLoader();

    const handleGltfLoaded = (loadedGltf: GLTF) => {
      if (!isMounted) return;

      try {
        let meshCount = 0;
        let vertexCount = 0;
        const detectedPartsSet = new Set<string>();

        loadedGltf.scene.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh;
            meshCount++;
            if (mesh.geometry) {
              vertexCount += mesh.geometry.attributes.position?.count || 0;
            }
            const detected = getObjectComponentFamily(mesh);
            if (detected) detectedPartsSet.add(detected);
          }
        });

        // Center model geometry at origin
        const box = new THREE.Box3().setFromObject(loadedGltf.scene);
        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());
        loadedGltf.scene.position.sub(center);

        const maxDim = Math.max(size.x, size.y, size.z, 0.1);
        const dist = maxDim * 1.85;

        const partsList = Array.from(detectedPartsSet);
        setDetectedPartsList(partsList);
        setCameraDistance(dist);
        setGltf(loadedGltf);
        setLoading(false);

        onLoaded?.({
          meshCount,
          vertexCount,
          dimensions: {
            x: Number(size.x.toFixed(2)),
            y: Number(size.y.toFixed(2)),
            z: Number(size.z.toFixed(2)),
          },
          detectedParts: partsList,
        });
      } catch (e: any) {
        if (!isMounted) return;
        const msg = e?.message || 'Error al procesar la geometría 3D';
        console.error('Error procesando GLTF:', e);
        setErrorMsg(msg);
        onError?.(msg);
        setLoading(false);
      }
    };

    const loadModel = async () => {
      try {
        let arrayBuffer: ArrayBuffer;

        if (src.startsWith('data:')) {
          arrayBuffer = dataUriToArrayBuffer(src);
        } else {
          const res = await fetch(src, { credentials: 'same-origin' });
          if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
          arrayBuffer = await res.arrayBuffer();
        }

        if (!isMounted) return;

        loader.parse(
          arrayBuffer,
          '',
          (loadedGltf) => {
            if (!isMounted) return;
            handleGltfLoaded(loadedGltf);
          },
          (err: any) => {
            if (!isMounted) return;
            console.error('Error en GLTFLoader.parse:', err);
            const detail = err?.message || String(err || '');
            const msg = detail
              ? `No se pudo procesar el modelo 3D (${detail})`
              : 'Error al procesar la geometría 3D.';
            setErrorMsg(msg);
            onError?.(msg);
            setLoading(false);
          },
        );
      } catch (err: any) {
        if (!isMounted) return;
        console.error('Error al obtener archivo 3D:', err);
        const detail = err?.message || String(err || '');
        const msg = `No se pudo cargar el archivo 3D (${detail})`;
        setErrorMsg(msg);
        onError?.(msg);
        setLoading(false);
      }
    };

    loadModel();

    return () => {
      isMounted = false;
    };
  }, [src, onLoaded, onError]);

  // Selected component detail lookup
  const selectedComponentDetail = useMemo(() => {
    if (!selectedFamily || components.length === 0) return null;
    return (
      components.find((c) => {
        const fam = detectComponentFamily(c.tipo);
        return fam === selectedFamily;
      }) || null
    );
  }, [selectedFamily, components]);

  const assessmentSummaryList = useMemo(() => {
    if (!assessments) return [];
    return detectedPartsList.map((fam) => {
      const status = assessments[fam] || 'pending';
      return {
        family: fam,
        name: familyDisplayNames[fam] || fam,
        status,
        color: workAssessmentColors[status] || '#94a3b8',
        label: workAssessmentLabels[status] || 'Sin clasificar',
      };
    });
  }, [assessments, detectedPartsList]);

  return (
    <div
      className="cad-viewer-container"
      style={{
        position: 'relative',
        width: '100%',
        height,
        background: 'linear-gradient(145deg, #1e293b 0%, #0f172a 100%)',
        borderRadius: '8px',
        overflow: 'hidden',
        border: '1px solid #334155',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Barra de herramientas superior */}
      {showControls && (
        <div
          className="cad-viewer-toolbar"
          style={{
            position: 'absolute',
            top: '12px',
            left: '12px',
            right: '12px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            zIndex: 10,
            pointerEvents: 'none',
            flexWrap: 'wrap',
            gap: '8px',
          }}
        >
          {/* Modos de visualización */}
          <div
            style={{
              display: 'flex',
              gap: '6px',
              background: 'rgba(15, 23, 42, 0.88)',
              padding: '6px 10px',
              borderRadius: '6px',
              border: '1px solid rgba(255,255,255,0.14)',
              pointerEvents: 'auto',
              backdropFilter: 'blur(8px)',
              alignItems: 'center',
            }}
          >
            {assessments && Object.keys(assessments).length > 0 && (
              <button
                type="button"
                className={activeRenderMode === 'assessment' ? 'primary' : 'outline'}
                style={{
                  fontSize: '11px',
                  padding: '4px 9px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                }}
                onClick={() => setActiveRenderMode('assessment')}
                title="Semáforo de daños HPI (Verde/Amarillo/Rojo)"
              >
                <span
                  style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    background: activeRenderMode === 'assessment' ? '#ffffff' : '#22c55e',
                    boxShadow: '0 0 6px #22c55e',
                  }}
                />
                Semáforo Daños
              </button>
            )}
            <button
              type="button"
              className={activeRenderMode === 'original' ? 'primary' : 'outline'}
              style={{ fontSize: '11px', padding: '4px 8px' }}
              onClick={() => setActiveRenderMode('original')}
              title="Colores y materiales originales de Inventor"
            >
              Original CAD
            </button>
            <button
              type="button"
              className={activeRenderMode === 'metallic' ? 'primary' : 'outline'}
              style={{ fontSize: '11px', padding: '4px 8px' }}
              onClick={() => setActiveRenderMode('metallic')}
              title="Acabado metálico HPI (Acero cromado pulido)"
            >
              Metálico HPI
            </button>
            <button
              type="button"
              className={activeRenderMode === 'wireframe' ? 'primary' : 'outline'}
              style={{ fontSize: '11px', padding: '4px 8px' }}
              onClick={() => setActiveRenderMode('wireframe')}
              title="Malla alámbrica de polígonos"
            >
              Alámbrico
            </button>
          </div>

          {/* Slider de Despiece / Explosión interactiva */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              background: 'rgba(15, 23, 42, 0.88)',
              padding: '6px 12px',
              borderRadius: '6px',
              border: '1px solid rgba(255,255,255,0.14)',
              pointerEvents: 'auto',
              backdropFilter: 'blur(8px)',
              fontSize: '11.5px',
              color: '#cbd5e1',
            }}
          >
            <Sliders size={13} style={{ color: '#007e91' }} />
            <span style={{ fontWeight: 600 }}>Despiece:</span>
            <input
              type="range"
              min={0}
              max={100}
              value={separation}
              onChange={(e) => setSeparation(Number(e.target.value))}
              style={{ width: '100px', cursor: 'pointer', accentColor: '#007e91' }}
              title="Desliza para separar las piezas en vista explosionada"
            />
            <span
              style={{ minWidth: '32px', textAlign: 'right', fontWeight: 700, color: '#38bdf8' }}
            >
              {separation}%
            </span>
            <button
              type="button"
              className="outline"
              style={{ fontSize: '10.5px', padding: '2px 6px' }}
              onClick={() => setSeparation(0)}
              title="Cilindro completamente ensamblado"
            >
              0%
            </button>
            <button
              type="button"
              className="outline"
              style={{ fontSize: '10.5px', padding: '2px 6px' }}
              onClick={() => setSeparation(100)}
              title="Separación máxima de componentes"
            >
              100%
            </button>
          </div>

          {/* Vistas de cámara y rotación */}
          <div
            style={{
              display: 'flex',
              gap: '5px',
              background: 'rgba(15, 23, 42, 0.88)',
              padding: '6px 10px',
              borderRadius: '6px',
              border: '1px solid rgba(255,255,255,0.14)',
              pointerEvents: 'auto',
              backdropFilter: 'blur(8px)',
            }}
          >
            <button
              type="button"
              className="outline"
              style={{
                fontSize: '11px',
                padding: '4px 8px',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
              }}
              onClick={() => setIsRotating(!isRotating)}
              title={isRotating ? 'Pausar giro automático' : 'Giro continuo de exhibición'}
            >
              {isRotating ? <Pause size={12} /> : <Play size={12} />}
              {isRotating ? 'Pausa' : 'Girar'}
            </button>
            <button
              type="button"
              className={cameraView === 'iso' ? 'primary' : 'outline'}
              style={{ fontSize: '11px', padding: '4px 8px' }}
              onClick={() => {
                setCameraView('iso');
                setResetCount((c) => c + 1);
              }}
            >
              Iso
            </button>
            <button
              type="button"
              className={cameraView === 'front' ? 'primary' : 'outline'}
              style={{ fontSize: '11px', padding: '4px 8px' }}
              onClick={() => {
                setCameraView('front');
                setResetCount((c) => c + 1);
              }}
            >
              Frente
            </button>
            <button
              type="button"
              className={cameraView === 'side' ? 'primary' : 'outline'}
              style={{ fontSize: '11px', padding: '4px 8px' }}
              onClick={() => {
                setCameraView('side');
                setResetCount((c) => c + 1);
              }}
            >
              Lateral
            </button>
            <button
              type="button"
              className="outline"
              style={{ fontSize: '11px', padding: '4px 8px' }}
              onClick={() => setResetCount((c) => c + 1)}
              title="Restablecer posición de cámara"
            >
              <RotateCw size={12} />
            </button>
          </div>
        </div>
      )}

      {/* Canvas 3D */}
      <div style={{ flex: 1, width: '100%', height: '100%', position: 'relative' }}>
        {loading && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'center',
              color: '#94a3b8',
              zIndex: 5,
              background: 'rgba(15, 23, 42, 0.75)',
            }}
          >
            <Loader2
              size={32}
              className="animate-spin"
              style={{ color: '#007e91', marginBottom: '8px' }}
            />
            <span style={{ fontSize: '13px' }}>Cargando ensamble 3D de Inventor...</span>
          </div>
        )}

        {errorMsg && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'center',
              color: '#ef4444',
              zIndex: 5,
              padding: '20px',
              textAlign: 'center',
            }}
          >
            <AlertCircle size={36} style={{ marginBottom: '10px' }} />
            <b style={{ fontSize: '14px', marginBottom: '4px' }}>Error al visualizar modelo 3D</b>
            <span style={{ fontSize: '12px', color: '#94a3b8', maxWidth: '380px' }}>
              {errorMsg}
            </span>
          </div>
        )}

        {gltf && !errorMsg && (
          <Canvas
            shadows
            dpr={[1, 1.5]}
            camera={{
              position: [cameraDistance * 0.85, cameraDistance * 0.65, cameraDistance * 1.15],
              fov: 42,
            }}
            style={{ width: '100%', height: '100%' }}
          >
            <ambientLight intensity={0.9} />
            <hemisphereLight args={['#ffffff', '#475569', 0.65]} />
            <directionalLight
              position={[cameraDistance * 1.5, cameraDistance * 2, cameraDistance * 1.5]}
              intensity={2.0}
              castShadow
              shadow-mapSize={[1024, 1024]}
            />
            <directionalLight
              position={[-cameraDistance * 1.5, cameraDistance, -cameraDistance * 1.5]}
              intensity={0.9}
            />

            <LoadedScene
              gltf={gltf}
              renderMode={activeRenderMode}
              assessments={assessments}
              separation={separation}
              selectedFamily={selectedFamily}
              onSelectFamily={setSelectedFamily}
              hotspots={points}
            />

            <SceneSetup
              cameraDistance={cameraDistance}
              autoRotate={isRotating}
              cameraView={cameraView}
              resetSignal={resetCount}
            />

            {/* Sombra de piso suave */}
            <mesh
              position={[0, -cameraDistance * 0.4, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
              receiveShadow
            >
              <planeGeometry args={[cameraDistance * 8, cameraDistance * 8]} />
              <shadowMaterial transparent opacity={0.35} />
            </mesh>
          </Canvas>
        )}

        {/* Tarjeta flotante de inspección para la pieza seleccionada */}
        {selectedFamily && (
          <div
            style={{
              position: 'absolute',
              bottom: '48px',
              left: '12px',
              maxWidth: '360px',
              background: 'rgba(15, 23, 42, 0.94)',
              border: '1px solid #334155',
              borderRadius: '8px',
              padding: '12px 14px',
              boxShadow: '0 4px 16px rgba(0,0,0,0.45)',
              zIndex: 15,
              backdropFilter: 'blur(8px)',
              color: '#e2e8f0',
              fontSize: '12px',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '6px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span
                  style={{
                    width: '10px',
                    height: '10px',
                    borderRadius: '50%',
                    background:
                      workAssessmentColors[assessments?.[selectedFamily] || 'pending'] || '#94a3b8',
                  }}
                />
                <strong style={{ fontSize: '13px', color: '#f8fafc' }}>
                  {familyDisplayNames[selectedFamily] || selectedFamily}
                </strong>
              </div>
              <button
                type="button"
                onClick={() => setSelectedFamily(null)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#94a3b8',
                  cursor: 'pointer',
                  padding: '2px',
                }}
              >
                <X size={14} />
              </button>
            </div>

            <div style={{ fontSize: '11px', color: '#94a3b8', marginBottom: '8px' }}>
              Estado taller:{' '}
              <strong
                style={{
                  color:
                    workAssessmentColors[assessments?.[selectedFamily] || 'pending'] || '#cbd5e1',
                }}
              >
                {workAssessmentLabels[assessments?.[selectedFamily] || 'pending']}
              </strong>
            </div>

            {selectedComponentDetail?.comentario && (
              <div style={{ marginBottom: '6px', lineHeight: 1.4 }}>
                <span style={{ color: '#64748b', fontSize: '10.5px' }}>Observación: </span>
                <span style={{ color: '#cbd5e1' }}>{selectedComponentDetail.comentario}</span>
              </div>
            )}

            {selectedComponentDetail?.recomendacion && (
              <div style={{ marginBottom: '8px', lineHeight: 1.4 }}>
                <span style={{ color: '#64748b', fontSize: '10.5px' }}>Recomendación: </span>
                <span style={{ color: '#38bdf8' }}>{selectedComponentDetail.recomendacion}</span>
              </div>
            )}

            {/* Fotos de inspección del taller para esta pieza */}
            {selectedComponentDetail?.fotos && selectedComponentDetail.fotos.length > 0 && (
              <div style={{ marginTop: '8px' }}>
                <div style={{ fontSize: '10.5px', color: '#64748b', marginBottom: '4px' }}>
                  Fotos de inspección ({selectedComponentDetail.fotos.length}):
                </div>
                <div
                  style={{ display: 'flex', gap: '6px', overflowX: 'auto', paddingBottom: '4px' }}
                >
                  {selectedComponentDetail.fotos.map((photo) => (
                    <img
                      key={photo.id}
                      src={photo.dataUrl}
                      alt={photo.nombre}
                      onClick={() => setSelectedPhoto(photo)}
                      style={{
                        width: '48px',
                        height: '48px',
                        objectFit: 'cover',
                        borderRadius: '4px',
                        border: '1px solid #475569',
                        cursor: 'pointer',
                        flexShrink: 0,
                      }}
                      title={`Ver foto: ${photo.nombre}`}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Modal de foto ampliada */}
        {selectedPhoto && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'rgba(0,0,0,0.85)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'center',
              zIndex: 30,
              padding: '20px',
            }}
            onClick={() => setSelectedPhoto(null)}
          >
            <div
              style={{ position: 'relative', maxWidth: '90%', maxHeight: '85%' }}
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={selectedPhoto.dataUrl}
                alt={selectedPhoto.nombre}
                style={{
                  maxWidth: '100%',
                  maxHeight: '75vh',
                  borderRadius: '6px',
                  boxShadow: '0 8px 30px rgba(0,0,0,0.8)',
                }}
              />
              <button
                type="button"
                onClick={() => setSelectedPhoto(null)}
                style={{
                  position: 'absolute',
                  top: '-12px',
                  right: '-12px',
                  background: '#ef4444',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '50%',
                  width: '28px',
                  height: '28px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <X size={16} />
              </button>
            </div>
            <span style={{ color: '#cbd5e1', fontSize: '12px', marginTop: '10px' }}>
              {selectedPhoto.nombre}
            </span>
          </div>
        )}
      </div>

      {/* Barra de Leyenda de Semáforo interactiva */}
      {assessmentSummaryList.length > 0 && (
        <div
          style={{
            background: 'rgba(15, 23, 42, 0.98)',
            borderTop: '1px solid #334155',
            padding: '6px 12px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            overflowX: 'auto',
            fontSize: '11px',
          }}
        >
          <span style={{ color: '#64748b', fontWeight: 600, flexShrink: 0 }}>Mapeo Semáforo:</span>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'nowrap' }}>
            {assessmentSummaryList.map((item) => {
              const isSelected = selectedFamily === item.family;
              return (
                <button
                  key={item.family}
                  type="button"
                  onClick={() => setSelectedFamily(isSelected ? null : item.family)}
                  style={{
                    background: isSelected ? 'rgba(56, 189, 248, 0.2)' : 'rgba(30, 41, 59, 0.8)',
                    border: isSelected ? '1px solid #38bdf8' : '1px solid #334155',
                    borderRadius: '12px',
                    padding: '3px 9px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                    cursor: 'pointer',
                    color: isSelected ? '#38bdf8' : '#e2e8f0',
                    fontSize: '11px',
                    flexShrink: 0,
                    transition: 'all 0.15s ease',
                  }}
                  title={`Clic para resaltar ${item.name} (${item.label})`}
                >
                  <span
                    style={{
                      width: '7px',
                      height: '7px',
                      borderRadius: '50%',
                      background: item.color,
                    }}
                  />
                  <span>{item.name}:</span>
                  <strong style={{ color: item.color }}>{item.label}</strong>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Pie de estado del visor */}
      <div
        style={{
          padding: '6px 12px',
          background: 'rgba(15, 23, 42, 0.95)',
          borderTop: '1px solid #1e293b',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: '11px',
          color: '#64748b',
        }}
      >
        <span>
          {filename ? (
            <>
              Archivo: <strong style={{ color: '#cbd5e1' }}>{filename}</strong>
            </>
          ) : (
            'Modelo 3D cargado'
          )}
        </span>
        <span>
          Clic en pieza para inspección · Desliza &quot;Despiece&quot; para explosión · Orbitar con
          botón izquierdo
        </span>
      </div>
    </div>
  );
};

export default CadModelViewer;
