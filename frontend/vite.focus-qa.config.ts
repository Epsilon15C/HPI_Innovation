import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import {fileURLToPath} from 'node:url';
export default defineConfig({plugins:[react(),{
 name:'focus-qa-graph',generateBundle(){
  const modules=[...this.getModuleIds()].filter(id=>!id.startsWith('\0')).sort();
  if(modules.some(id=>/node_modules\/(three|@react-three)\//.test(id)))throw Error('El bundle DOM no puede incorporar Three/WebGL');
  this.emitFile({type:'asset',fileName:'qa-graph.json',source:JSON.stringify({scope:'DOM fixture; not WebGL or saved report acceptance',alias:{from:'./AssemblyScene',to:'qa/AssemblyScene.focus-qa.tsx',behavior:'calls actual Core onError to enter its real 2D fallback'},modules},null,2)});
 }
}],resolve:{alias:[{find:/^\.\/AssemblyScene$/,replacement:fileURLToPath(new URL('./qa/AssemblyScene.focus-qa.tsx',import.meta.url))}]},base:'/',build:{outDir:'dist-focus-qa',sourcemap:false,rollupOptions:{input:'focus-qa.html'}}});
