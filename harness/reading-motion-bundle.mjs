// Lean DOM-only bundle: same product modules; no Vite transform of icon barrel.
import {build} from '../frontend/node_modules/esbuild/lib/main.js';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url)),stage=process.argv[2];
if(!['red','green'].includes(stage))throw Error('Expected immutable red or green stage');
const out=path.join(root,'.local/exportaciones/2026-10-29/lectura-estable-ui',stage+'-bundle');
await mkdir(out,{recursive:true});
const result=await build({absWorkingDir:root,entryPoints:['frontend/qa/client-reading.tsx'],outfile:path.join(out,'assets/reading.js'),bundle:true,format:'esm',platform:'browser',target:'es2020',jsx:'automatic',minify:false,sourcemap:false,metafile:true,define:{'process.env.NODE_ENV':'"production"'},plugins:[{
 name:'reading-dom-scope',setup(b){
  if(stage==='red')b.onLoad({filter:/[\\/]frontend[\\/]src[\\/]client[\\/](ClientPortal\.tsx|client-portal\.css)$/},async args=>({contents:await readFile(path.join(root,'.local/exportaciones/2026-10-29/lectura-estable-ui/before',path.relative(root,args.path)),'utf8'),loader:args.path.endsWith('.css')?'css':'tsx',resolveDir:path.dirname(args.path)}));
  b.onResolve({filter:/AssemblyViewerCore$/},()=>({path:path.join(root,'frontend/qa/ReadingSceneOmitted.tsx')}));
  b.onResolve({filter:/^lucide-react$/},()=>({path:'reading-icons',namespace:'qa-icons'}));
  b.onLoad({filter:/.*/,namespace:'qa-icons'},()=>({contents:['chevron-left','chevron-right','lock-keyhole','arrow-right'].map((name,i)=>`export {default as ${['ChevronLeft','ChevronRight','LockKeyhole','ArrowRight'][i]}} from './${name}.js';`).join('\n'),resolveDir:path.join(root,'frontend/node_modules/lucide-react/dist/esm/icons'),loader:'js'}));
  b.onResolve({filter:/^(three|@react-three)(\/|$)/},()=>{throw Error('3D dependency is excluded from this DOM fixture');});
 }
}]});
const modules=Object.keys(result.metafile.inputs);
if(modules.some(id=>/node_modules[\\/](three|@react-three)[\\/]|[\\/]AssemblyViewerCore\.tsx$|[\\/]AssemblyScene\.tsx$/.test(id)))throw Error('Unexpected 3D graph');
await writeFile(path.join(out,'qa-graph.json'),JSON.stringify({scope:'synthetic DOM only',icons:'four original Lucide icons through narrow entry; no icon mocks',modules},null,2));
await writeFile(path.join(out,'reading-qa.html'),'<!doctype html><html lang="es"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>HPI · QA lectura estable</title><link rel="stylesheet" href="/assets/reading.css"></head><body><div id="root"></div><script type="module" src="/assets/reading.js"></script></body></html>');
console.log(JSON.stringify({stage,modules:modules.length,outputs:Object.keys(result.metafile.outputs)}));