export function hpiManualChunks(id: string): string | undefined {
  const normalized = id.replace(/\\/g, '/');

  // Keep Vite's preload helper in the core runtime chunk so entry points never
  // statically import deferred chunks like vendor-r3f / vendor-three.
  if (normalized.includes('vite/preload-helper')) {
    return 'vendor-react';
  }

  if (!normalized.includes('/node_modules/')) return undefined;

  if (
    normalized.includes('/node_modules/react/') ||
    normalized.includes('/node_modules/react-dom/') ||
    normalized.includes('/node_modules/scheduler/')
  ) {
    return 'vendor-react';
  }

  if (normalized.includes('/node_modules/lucide-react/')) {
    return 'vendor-icons';
  }

  if (normalized.includes('/node_modules/three/')) {
    return 'vendor-three';
  }

  if (
    normalized.includes('/node_modules/@react-three/') ||
    normalized.includes('/node_modules/three-stdlib/') ||
    normalized.includes('/node_modules/camera-controls/') ||
    normalized.includes('/node_modules/troika-') ||
    normalized.includes('/node_modules/maath/') ||
    normalized.includes('/node_modules/meshoptimizer/') ||
    normalized.includes('/node_modules/suspend-react/') ||
    normalized.includes('/node_modules/zustand/') ||
    normalized.includes('/node_modules/its-fine/')
  ) {
    return 'vendor-r3f';
  }

  if (
    normalized.includes('/node_modules/pdf-lib/') ||
    normalized.includes('/node_modules/@pdf-lib/')
  ) {
    return 'vendor-pdf';
  }

  if (normalized.includes('/node_modules/pizzip/')) {
    return 'vendor-word';
  }

  return undefined;
}
