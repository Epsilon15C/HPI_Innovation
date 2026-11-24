import React, { useEffect, useRef, useState, useMemo } from 'react';
import { Canvas, useThree, type ThreeEvent } from '@react-three/fiber';
import { OrbitControls, Html } from '@react-three/drei';
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RotateCw, Play, Pause, AlertCircle, Loader2, Sliders, X } from 'lucide-react';
import {
  workAssessmentColors,
  workAssessmentLabels,
  type WorkAssessmentStatus,
} from '../../../shared/cylinder-viewer';

export interface CadModelStats {
  meshCount: number;
  vertexCount: number;
  dimensions: { x: number; y: number; z: number };
  detectedParts: string[];
}

export type CadRenderMode = 'assessment' | 'original' | 'metallic' | 'wireframe';

export interface CadComponentPhoto {
  id: string;
  nombre: string;
  dataUrl: string;
}

export interface CadComponentDetail {
  id: string;
  tipo: string;
  posicion?: string;
  comentario?: string;
  recomendacion?: string;
  workAssessment?: 'good' | 'minor' | 'work' | 'pending';
  fotos?: CadComponentPhoto[];
}

export interface CadHotspot {
  id: string;
  partFamily?: string;
  position: [number, number, number];
  label?: string;
  status?: WorkAssessmentStatus;
  observation?: string;
  photoUrl?: string;
}

export interface CadModelViewerProps {
  src: string; // Base64 dataUrl, blob url, or http url
  filename?: string;
  assessments?: Record<string, 'good' | 'minor' | 'work' | 'pending'>;
  components?: CadComponentDetail[];
  points?: CadHotspot[];
  renderMode?: CadRenderMode;
  autoRotate?: boolean;
  onLoaded?: (stats: CadModelStats) => void;
  onError?: (err: string) => void;
  height?: string | number;
  showControls?: boolean;
}

// Map common names from Autodesk Inventor to cylinder parts
export function detectComponentFamily(name: string): string | null {
  if (!name) return null;
  const n = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  if (
    n.includes('camisa') ||
    n.includes('barrel') ||
    n.includes('cilindro') ||
    n.includes('tubo') ||
    n.includes('cylinder_body')
  )
    return 'camisa';
  if (
    n.includes('vastago') ||
    n.includes('rod') ||
    n.includes('eje') ||
    n.includes('piston_rod') ||
    n.includes('cancamo')
  )
    return 'vastago';
  if (
    n.includes('tapa_post') ||
    n.includes('tapa post') ||
    n.includes('rear_cap') ||
    n.includes('fondo') ||
    n.includes('culata')
  )
    return 'tapa_posterior';
  if (n.includes('tapa') || n.includes('cap') || n.includes('gland') || n.includes('head'))
    return 'tapa';
  if (n.includes('piston') || n.includes('embolo')) return 'piston';
  if (n.includes('sobretapa') || n.includes('sobre-tapa') || n.includes('front_cover'))
    return 'sobretapa';
  if (n.includes('intermedio') || n.includes('intermediate') || n.includes('etapa'))
    return 'intermedio';
  return null;
}

// Recursively traverse up ancestor chain until recognized family is found
export function getObjectComponentFamily(obj: THREE.Object3D): string | null {
  let curr: THREE.Object3D | null = obj;
  while (curr && curr.type !== 'Scene') {
    if (curr.name) {
      const fam = detectComponentFamily(curr.name);
      if (fam) return fam;
    }
    curr = curr.parent;
  }
  return null;
}

export const familyDisplayNames: Record<string, string> = {
  camisa: 'Camisa / Cilindro',
  vastago: 'Vástago cromado',
  tapa: 'Tapa principal / Cabezal',
  piston: 'Pistón hidráulico',
  tapa_posterior: 'Tapa posterior / Fondo',
  sobretapa: 'Sobretapa delantera',
  intermedio: 'Cuerpo intermedio',
};

interface LoadedSceneProps {
  gltf: GLTF;
  renderMode: CadRenderMode;
  assessments?: Record<string, 'good' | 'minor' | 'work' | 'pending'>;
  separation: number;
  selectedFamily: string | null;
  onSelectFamily: (family: string | null) => void;
  hotspots?: CadHotspot[];
  onSelectHotspot?: (id: string) => void;
}

const LoadedScene: React.FC<LoadedSceneProps> = ({
  gltf,
  renderMode,
  assessments,
  separation,
  selectedFamily,
  onSelectFamily,
  hotspots = [],
  onSelectHotspot,
}) => {
  const { invalidate } = useThree();

  // Cache initial positions and compute cylinder orientation
  const sceneAnalysis = useMemo(() => {
    const scene = gltf.scene;

    // Cache original child positions
    scene.children.forEach((child) => {
      if (!child.userData.__origPos) {
        child.userData.__origPos = child.position.clone();
      }
    });

    // Compute bounding box & axis
    const overallBox = new THREE.Box3().setFromObject(scene);
    const size = overallBox.getSize(new THREE.Vector3());
    const center = overallBox.getCenter(new THREE.Vector3());

    let axis: 'x' | 'y' | 'z' = 'z';
    if (size.x >= size.y && size.x >= size.z) axis = 'x';
    else if (size.y >= size.x && size.y >= size.z) axis = 'y';
    else axis = 'z';

    const maxDim = Math.max(size.x, size.y, size.z, 0.1);

    // Detect front vs rear direction (+1 or -1 along axis)
    let frontCoord = 0;
    let rearCoord = 0;
    let hasFront = false;
    let hasRear = false;

    scene.children.forEach((child) => {
      const fam = getObjectComponentFamily(child);
      const b = new THREE.Box3().setFromObject(child);
      const cCenter = b.getCenter(new THREE.Vector3());
      if (fam === 'vastago' || fam === 'tapa') {
        frontCoord += cCenter[axis];
        hasFront = true;
      } else if (fam === 'piston' || fam === 'tapa_posterior') {
        rearCoord += cCenter[axis];
        hasRear = true;
      }
    });

    let dir = 1;
    if (hasFront && hasRear) {
      dir = frontCoord >= rearCoord ? 1 : -1;
    }

    return { axis, dir, maxDim, center };
  }, [gltf]);

  // Handle Explosion / Despiece separation
  useEffect(() => {
    const { axis, dir, maxDim, center } = sceneAnalysis;
    const factor = Math.max(0, Math.min(100, separation)) / 100;
    const scene = gltf.scene;

    scene.children.forEach((child) => {
      const origPos = (child.userData.__origPos as THREE.Vector3) || child.position;
      const fam = getObjectComponentFamily(child);
      let offsetVal = 0;

      if (fam === 'vastago') {
        offsetVal = dir * maxDim * 0.9 * factor;
      } else if (fam === 'tapa' || fam === 'sobretapa') {
        offsetVal = dir * maxDim * 0.45 * factor;
      } else if (fam === 'piston') {
        offsetVal = -dir * maxDim * 0.45 * factor;
      } else if (fam === 'tapa_posterior') {
        offsetVal = -dir * maxDim * 0.75 * factor;
      } else if (fam === 'camisa') {
        offsetVal = -dir * maxDim * 0.05 * factor;
      } else {
        // Welds or generic parts: displace slightly along axis based on its position relative to center
        const childBox = new THREE.Box3().setFromObject(child);
        const centerCoord = (childBox.min[axis] + childBox.max[axis]) / 2;
        const sign = centerCoord >= center[axis] ? 1 : -1;
        offsetVal = sign * dir * maxDim * 0.2 * factor;
      }

      const nextPos = origPos.clone();
      nextPos[axis] += offsetVal;
      child.position.copy(nextPos);
    });

    invalidate();
  }, [gltf, separation, sceneAnalysis, invalidate]);

  // Handle Render Mode & Damage Semáforo materials
  useEffect(() => {
    const scene = gltf.scene;

    // Cache original materials
    scene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        if (!mesh.userData.__origMaterial) {
          mesh.userData.__origMaterial = mesh.material;
        }
      }
    });

    const metallicMat = new THREE.MeshStandardMaterial({
      color: '#94a3b8',
      metalness: 0.85,
      roughness: 0.28,
    });

    const wireframeMat = new THREE.MeshStandardMaterial({
      color: '#007e91',
      wireframe: true,
    });

    scene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        const fam = getObjectComponentFamily(mesh);
        const isSelected = selectedFamily && fam === selectedFamily;

        if (renderMode === 'original') {
          mesh.material = mesh.userData.__origMaterial || mesh.material;
        } else if (renderMode === 'metallic') {
          if (isSelected) {
            mesh.material = new THREE.MeshStandardMaterial({
              color: '#38bdf8',
              metalness: 0.85,
              roughness: 0.28,
              emissive: new THREE.Color('#0284c7'),
              emissiveIntensity: 0.35,
            });
          } else {
            mesh.material = metallicMat;
          }
        } else if (renderMode === 'wireframe') {
          mesh.material = wireframeMat;
        } else if (renderMode === 'assessment') {
          let status: WorkAssessmentStatus = 'pending';
          if (fam && assessments && assessments[fam]) {
            status = assessments[fam];
          }
          const baseColor = workAssessmentColors[status] || '#94a3b8';

          mesh.material = new THREE.MeshStandardMaterial({
            color: baseColor,
            metalness: 0.52,
            roughness: 0.36,
            emissive: isSelected ? new THREE.Color('#38bdf8') : new THREE.Color('#000000'),
            emissiveIntensity: isSelected ? 0.35 : 0,
          });
        }
      }
    });

    invalidate();
  }, [gltf, renderMode, assessments, selectedFamily, invalidate]);

  // Click on mesh to select part family
  const handleMeshClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta > 4) return; // Ignore drag/orbit movements
    const fam = getObjectComponentFamily(e.object);
    if (fam) {
      onSelectFamily(fam === selectedFamily ? null : fam);
    }
  };

  return (
    <group onPointerDown={handleMeshClick}>
      <primitive object={gltf.scene} />

      {/* Render Hotspot markers on the CAD model */}
      {hotspots.map((spot, idx) => {
        const status = spot.status || 'pending';
        const color = workAssessmentColors[status] || '#94a3b8';
        return (
          <group key={spot.id || idx} position={spot.position}>
            <mesh
              onClick={(e) => {
                e.stopPropagation();
                onSelectHotspot?.(spot.id);
              }}
            >
              <sphereGeometry args={[0.025, 16, 16]} />
              <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.6} />
            </mesh>
            <Html center distanceFactor={8} zIndexRange={[10, 0]}>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectHotspot?.(spot.id);
                }}
                style={{
                  width: '24px',
                  height: '24px',
                  borderRadius: '50%',
                  background: color,
                  color: '#ffffff',
                  border: '2px solid #ffffff',
                  boxShadow: '0 2px 6px rgba(0,0,0,0.4)',
                  fontSize: '11px',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  transform: 'scale(1)',
                  transition: 'transform 0.15s ease',
                }}
                title={spot.label || `Punto ${idx + 1}`}
              >
                {idx + 1}
              </button>
            </Html>
          </group>
        );
      })}
    </group>
  );
};

interface SceneSetupProps {
  cameraDistance: number;
  autoRotate: boolean;
  cameraView: 'iso' | 'front' | 'side' | 'top';
  resetSignal: number;
}

const SceneSetup: React.FC<SceneSetupProps> = ({
  cameraDistance,
  autoRotate,
  cameraView,
  resetSignal,
}) => {
  const { camera, invalidate } = useThree();
  const controlsRef = useRef<any>(null);

  useEffect(() => {
    const d = cameraDistance || 5;
    let pos: [number, number, number] = [d * 0.9, d * 0.6, d * 1.2];

    if (cameraView === 'front') {
      pos = [0, 0, d * 1.5];
    } else if (cameraView === 'side') {
      pos = [d * 1.5, 0, 0];
    } else if (cameraView === 'top') {
      pos = [0, d * 1.5, 0.001];
    } else {
      // iso
      pos = [d * 0.85, d * 0.65, d * 1.15];
    }

    camera.position.set(...pos);
    camera.lookAt(0, 0, 0);
    if (controlsRef.current) {
      controlsRef.current.target.set(0, 0, 0);
      controlsRef.current.update();
    }
    invalidate();
  }, [cameraView, resetSignal, cameraDistance, camera, invalidate]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      autoRotate={autoRotate}
      autoRotateSpeed={1.5}
      enableDamping
      dampingFactor={0.06}
      minDistance={0.3}
      maxDistance={cameraDistance * 10}
    />
  );
};

function dataUriToArrayBuffer(dataUri: string): ArrayBuffer {
  const commaIdx = dataUri.indexOf(',');
  const base64 = commaIdx >= 0 ? dataUri.slice(commaIdx + 1) : dataUri;
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes.buffer;
}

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
          const res = await fetch(src);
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
