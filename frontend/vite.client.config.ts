import {defineConfig} from 'vite';import react from '@vitejs/plugin-react';
export default defineConfig({plugins:[react()],base:'/cliente/',build:{outDir:'dist-client',sourcemap:false,rollupOptions:{input:'cliente.html'}}});
