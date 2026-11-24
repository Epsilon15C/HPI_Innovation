import React, { useEffect, useMemo, useRef } from 'react';
import { useThree, type ThreeEvent } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  workAssessmentColors,
  type WorkAssessmentStatus,
} from '../../../../shared/cylinder-viewer';
import { getObjectComponentFamily, type CadHotspot, type CadRenderMode } from './cadModelUtils';

export interface LoadedSceneProps {
  gltf: GLTF;
  renderMode: CadRenderMode;
  assessments?: Record<string, 'good' | 'minor' | 'work' | 'pending'>;
  separation: number;
  selectedFamily: string | null;
  onSelectFamily: (family: string | null) => void;
  hotspots?: CadHotspot[];
  onSelectHotspot?: (id: string) => void;
}

export const LoadedScene: React.FC<LoadedSceneProps> = ({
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

  const sceneAnalysis = useMemo(() => {
    const scene = gltf.scene;

    scene.children.forEach((child) => {
      if (!child.userData.__origPos) {
        child.userData.__origPos = child.position.clone();
      }
    });

    const overallBox = new THREE.Box3().setFromObject(scene);
    const size = overallBox.getSize(new THREE.Vector3());
    const center = overallBox.getCenter(new THREE.Vector3());

    let axis: 'x' | 'y' | 'z' = 'z';
    if (size.x >= size.y && size.x >= size.z) axis = 'x';
    else if (size.y >= size.x && size.y >= size.z) axis = 'y';
    else axis = 'z';

    const maxDim = Math.max(size.x, size.y, size.z, 0.1);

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

  useEffect(() => {
    const scene = gltf.scene;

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

  const handleMeshClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta > 4) return;
    const fam = getObjectComponentFamily(e.object);
    if (fam) {
      onSelectFamily(fam === selectedFamily ? null : fam);
    }
  };

  return (
    <group onPointerDown={handleMeshClick}>
      <primitive object={gltf.scene} />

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

export interface SceneSetupProps {
  cameraDistance: number;
  autoRotate: boolean;
  cameraView: 'iso' | 'front' | 'side' | 'top';
  resetSignal: number;
}

export const SceneSetup: React.FC<SceneSetupProps> = ({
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
