// Small contract test only: no browser, bundle build, database or WebGL.
import ts from 'typescript';
import {mkdir,readFile,writeFile,mkdtemp} from 'node:fs/promises';
import {dirname,join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
const root='/qa-in';
const out=await mkdtemp(join(tmpdir(),'hpi-focus-'));
const sources=[
 'frontend/src/components/inspectionFocus.ts',
 'backend/tests/inspection-focus.test.ts',
 'shared/studio-playback.ts',
 'backend/tests/studio-playback.test.ts',
];
await writeFile(join(out,'package.json'),JSON.stringify({type:'module'}));
for(const file of sources){
 const source=await readFile(join(root,file),'utf8');
 const result=ts.transpileModule(source,{fileName:file,reportDiagnostics:true,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,strict:true}});
 const errors=(result.diagnostics||[]).filter(d=>d.category===ts.DiagnosticCategory.Error);
 if(errors.length)throw Error(ts.formatDiagnosticsWithColorAndContext(errors,{getCanonicalFileName:f=>f,getCurrentDirectory:()=>root,getNewLine:()=> '\n'}));
 const dest=join(out,file.replace(/\.ts$/,'.js'));
 await mkdir(dirname(dest),{recursive:true});await writeFile(dest,result.outputText);
}
const run=spawnSync(process.execPath,['--test',join(out,'backend/tests/inspection-focus.test.js'),join(out,'backend/tests/studio-playback.test.js')],{encoding:'utf8',env:{...process.env,NODE_OPTIONS:'--max-old-space-size=192'}});
process.stdout.write(run.stdout||'');process.stderr.write(run.stderr||'');
if(run.error)throw run.error;
process.exitCode=run.status??1;
