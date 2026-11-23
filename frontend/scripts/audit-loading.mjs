// Build graphs only: no server, account, database or private input. Never emit this report into dist.
import {build} from 'vite';
import {gzipSync} from 'node:zlib';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const normalize=id=>id.replaceAll('\\','/').replace(/^\/app\//u,'');
const reports=[];
const production=process.argv.includes('--build');
for(const [name,configFile] of [['worker','vite.config.ts'],['client','vite.client.config.ts']]){
 const outDir=production?(name==='worker'?'dist':'dist-client'):'/tmp/hpi-loading-'+name;
 const result=await build({configFile,logLevel:production?'warn':'silent',build:{outDir,emptyOutDir:true,sourcemap:false}});
 const chunks=await Promise.all((Array.isArray(result)?result:[result]).flatMap(r=>r.output).filter(c=>c.type==='chunk').map(async c=>{const bytes=await readFile(join(outDir,c.fileName));return {file:c.fileName,entry:c.isEntry,imports:c.imports,dynamicImports:c.dynamicImports,bytes:bytes.length,gzip:gzipSync(bytes).length,sha256:createHash('sha256').update(bytes).digest('hex'),modules:Object.entries(c.modules).map(([id,m])=>({id:normalize(id),renderedBytes:m.renderedLength}))};}));
 if(!chunks?.length)throw Error('La compilación no entregó un grafo');const byFile=new Map(chunks.map(c=>[c.file,c])),initial=new Set();
 function visit(file){if(initial.has(file))return;const chunk=byFile.get(file);if(!chunk)throw Error('Import estático sin resolver: '+file);initial.add(file);for(const target of chunk.imports)visit(target);}
 chunks.filter(c=>c.entry).forEach(c=>visit(c.file));const loaded=chunks.filter(c=>initial.has(c.file)),initialIds=loaded.flatMap(c=>c.modules.map(m=>m.id)),allIds=chunks.flatMap(c=>c.modules.map(m=>m.id));
 const matches=(ids,term)=>ids.some(id=>id.includes(term)),checks={...(name==='worker'?{formDeferred:!matches(initialIds,'src/components/EvaluationFormView.tsx'),administrationDeferred:!matches(initialIds,'src/components/RagAdminView.tsx'),readerDeferred:!matches(initialIds,'src/components/FullReportViewer.tsx')}:{}),threeDeferred:!matches(initialIds,'node_modules/three/'),wordDeferred:!matches(initialIds,'src/utils/reportWord.ts')&&!matches(initialIds,'node_modules/pizzip/'),photoEditorDeferred:!matches(initialIds,'src/components/PhotoInspection.tsx'),pdfEngineDeferred:!matches(initialIds,'node_modules/pdf-lib/'),...(name==='client'?{workerToolsAbsent:!matches(allIds,'src/components/PhotoInspection.tsx')&&!matches(allIds,'src/utils/reportWord.ts')&&!matches(allIds,'node_modules/pizzip/')&&!matches(allIds,'node_modules/pdf-lib/')}:{})};
 reports.push({name,checks,initial:{chunks:loaded.length,bytes:loaded.reduce((n,c)=>n+c.bytes,0),gzip:loaded.reduce((n,c)=>n+c.gzip,0),topModules:loaded.flatMap(c=>c.modules).sort((a,b)=>b.renderedBytes-a.renderedBytes).slice(0,16)},total:{chunks:chunks.length,bytes:chunks.reduce((n,c)=>n+c.bytes,0),gzip:chunks.reduce((n,c)=>n+c.gzip,0)},chunks});
}
const failures=reports.flatMap(r=>Object.entries(r.checks).filter(([,ok])=>!ok).map(([check])=>r.name+':'+check));
const output=production
 ? reports.map(({name,checks,initial:{bytes,gzip}})=>({name,checks,bytes,gzip}))
 : reports;
console.log(JSON.stringify({schemaVersion:2,unit:'compiled_js_bytes_on_disk',reports:output,failures}));
if(process.argv.includes('--check')&&failures.length)process.exitCode=1;
