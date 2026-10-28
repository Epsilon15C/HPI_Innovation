import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({plugins:[react()],base:'/',build:{outDir:'dist-session-qa',sourcemap:false,rollupOptions:{input:'session-qa.html'}}});
