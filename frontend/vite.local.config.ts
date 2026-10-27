import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({plugins:[react()],build:{emptyOutDir:false,rollupOptions:{input:'local.html'}},server:{host:'127.0.0.1',port:5183,proxy:{'/api':'http://127.0.0.1:3000'}}});
