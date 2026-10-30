import {defineConfig,type Plugin} from 'vite';
import react from '@vitejs/plugin-react';
import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';
const asset='<svg xmlns="http://www.w3.org/2000/svg" width="595" height="842"><rect width="595" height="842" fill="white"/><text x="25" y="28" font-size="12" fill="#526b71">QA · plantilla sintética, sin documento real</text></svg>';
function qaRoutes():Plugin{return {name:'reading-dom-qa',configureServer(server){server.middlewares.use((req,res,next)=>{
 const path=(req.url||'').split('?')[0];
 if(path.startsWith('/api/')){res.statusCode=405;res.end('QA has no API');return;}
 if(path==='/cliente/brand/hpi-logo.png'){res.setHeader('Content-Type','image/png');res.end(readFileSync(fileURLToPath(new URL('../brand/hpi-logo.png',import.meta.url))));return;}
 if(/^\/qa-reading-assets\/[a-z0-9-]+\.png$/.test(path)){res.setHeader('Content-Type','image/svg+xml');res.end(asset);return;}
 next();
 });},generateBundle(){
 const modules=[...this.getModuleIds()].filter(id=>!id.startsWith('\0')).sort();
 if(modules.some(id=>/node_modules[\\/](three|@react-three)[\\/]|[\\/]AssemblyViewerCore\.tsx$|[\\/]AssemblyScene\.tsx$/.test(id)))throw Error('QA DOM must not contain the 3D viewer');
 this.emitFile({type:'asset',fileName:'qa-graph.json',source:JSON.stringify({scope:'synthetic DOM navigation only; no WebGL, report delivery, DB or API',modules},null,2)});
 }};}
export default defineConfig({plugins:[react(),qaRoutes()],resolve:{alias:[{find:/^\.\.\/components\/AssemblyViewerCore$/,replacement:fileURLToPath(new URL('./qa/ReadingSceneOmitted.tsx',import.meta.url))}]},server:{host:'127.0.0.1',port:5188,strictPort:true},build:{outDir:'../.local/exportaciones/2026-10-29/lectura-estable-ui/bundle',emptyOutDir:false,sourcemap:false,rollupOptions:{input:'reading-qa.html'}}});