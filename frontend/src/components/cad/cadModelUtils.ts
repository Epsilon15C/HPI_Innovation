import type * as THREE from 'three';
import type { WorkAssessmentStatus } from '../../../../shared/cylinder-viewer';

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

export const familyDisplayNames: Record<string, string> = {
  camisa: 'Camisa / Cilindro',
  vastago: 'Vástago cromado',
  tapa: 'Tapa principal / Cabezal',
  piston: 'Pistón hidráulico',
  tapa_posterior: 'Tapa posterior / Fondo',
  sobretapa: 'Sobretapa delantera',
  intermedio: 'Cuerpo intermedio',
};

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
  if (n.includes('sobretapa') || n.includes('sobre-tapa') || n.includes('front_cover'))
    return 'sobretapa';
  if (n.includes('intermedio') || n.includes('intermediate') || n.includes('etapa'))
    return 'intermedio';
  if (n.includes('tapa') || n.includes('cap') || n.includes('gland') || n.includes('head'))
    return 'tapa';
  if (n.includes('piston') || n.includes('embolo')) return 'piston';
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

export function dataUriToArrayBuffer(dataUri: string): ArrayBuffer {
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
