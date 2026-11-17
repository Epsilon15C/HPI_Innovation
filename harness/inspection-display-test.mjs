import {build} from '../frontend/node_modules/esbuild/lib/main.js';import {mkdir} from 'node:fs/promises';import {spawnSync} from 'node:child_process';
const stage=process.argv[2],dir='.local/exportaciones/2026-11-02/corte-compacto/'+stage;await mkdir(dir,{recursive:true});
const entry=stage.startsWith('regression')?'frontend/qa/inspection-display.regression.ts':'frontend/qa/inspection-display.test.ts';await build({entryPoints:[entry],bundle:true,platform:'node',format:'esm',outfile:dir+'/test.mjs',external:['node:test','node:assert/strict'],logLevel:'warning'});
const result=spawnSync(process.execPath,['--max-old-space-size=192','--test',dir+'/test.mjs'],{encoding:'utf8'});process.stdout.write(result.stdout||'');process.stderr.write(result.stderr||'');process.exitCode=result.status??1;
