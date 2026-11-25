import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { hpiManualChunks } from './vite.chunks';

export default defineConfig({
  plugins: [react()],
  base: '/cliente/',
  build: {
    outDir: 'dist-client',
    sourcemap: false,
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      input: 'cliente.html',
      output: {
        manualChunks: hpiManualChunks,
      },
    },
  },
});
