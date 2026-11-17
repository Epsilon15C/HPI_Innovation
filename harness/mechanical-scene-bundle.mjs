// Native CPU bundle of real AssemblyScene, with narrow re-exports of installed implementations.
import {build} from '../frontend/node_modules/esbuild/lib/main.js';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {mkdir,writeFile,stat} from 'node:fs/promises';
const root=String.raw`E:\hpi manufacturing\proyectos\03-equipos-repuestos\HPI_Innovation_local`;
const stage=process.argv[2];if(!['before','after'].includes(stage))throw Error('stage required');const out=path.join(root,'.local/exportaciones/2026-11-02/3d-mecanico',stage+'-bundle');
try{await stat(out);throw Error('Bundle already exists; preserve evidence');}catch(e){if(e.code!=='ENOENT')throw e;}
await mkdir(out,{recursive:true});
const result=await build({absWorkingDir:root,entryPoints:['frontend/qa/scene-motion-entry.tsx'],outdir:out,entryNames:'assets/scene',chunkNames:'assets/[name]-[hash]',bundle:true,splitting:true,format:'esm',platform:'browser',target:'es2020',jsx:'automatic',minify:false,sourcemap:false,metafile:true,define:{'process.env.NODE_ENV':'"production"'},plugins:[{
 name:'real-scene-narrow-imports',setup(b){
  b.onResolve({filter:/^@react-three\/drei$/},()=>({path:'drei-real',namespace:'scoped-installed'}));
  b.onResolve({filter:/^three-stdlib$/},()=>({path:'stdlib-real',namespace:'scoped-installed'}));
  b.onLoad({filter:/^drei-real$/,namespace:'scoped-installed'},()=>({contents:"export {Html} from './web/Html.js';export {Line} from './core/Line.js';export {OrbitControls} from './core/OrbitControls.js';export {Edges} from './core/Edges.js';",resolveDir:path.join(root,'frontend/node_modules/@react-three/drei'),loader:'js'}));
  b.onLoad({filter:/^stdlib-real$/,namespace:'scoped-installed'},()=>({contents:['OrbitControls','LineSegments2','Line2','LineMaterial','LineSegmentsGeometry','LineGeometry'].map(name=>`export {${name}} from './${name==='OrbitControls'?'controls':'lines'}/${name}.js';`).join('\n'),resolveDir:path.join(root,'frontend/node_modules/three-stdlib'),loader:'js'}));
  b.onResolve({filter:/^(https?:|@mediapipe|@tensorflow|onnxruntime)/},args=>{throw Error('Disallowed external/ML module: '+args.path);});
 }
}]});
const modules=Object.keys(result.metafile.inputs);
for(const pattern of [/AssemblyScene\.tsx$/,/three[\\/]build[\\/]three/,/@react-three[\\/]fiber/,/drei[\\/]core[\\/]OrbitControls\.js$/])if(!modules.some(id=>pattern.test(id)))throw Error('Real scene dependency missing: '+pattern);
if(modules.some(id=>/ReadingSceneOmitted|AssemblyScene\.focus-qa|@mediapipe|@tensorflow|onnxruntime/.test(id)))throw Error('Invalid scene graph');
await writeFile(path.join(out,'qa-graph.json'),JSON.stringify({scope:'real AssemblyScene with synthetic data; bundle only, no rendered WebGL acceptance',narrowImports:'actual installed Drei and three-stdlib exports; no renderer mocks',modules,outputs:result.metafile.outputs},null,2));
await writeFile(path.join(out,'scene-qa.html'),'<!doctype html><html lang="es"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>HPI · escena sintética real</title><link rel="stylesheet" href="/assets/scene.css"></head><body><div id="root"></div><script type="module" src="/assets/scene.js"></script></body></html>');
console.log(JSON.stringify({modules:modules.length,outputs:Object.keys(result.metafile.outputs),serverStarted:false,webglRendered:false}));