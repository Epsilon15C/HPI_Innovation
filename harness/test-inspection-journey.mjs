import {build} from '../frontend/node_modules/esbuild/lib/main.js';
import {mkdir} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
const stage=process.argv[2];if(!['red','green','regression'].includes(stage))throw Error('stage required');const dir='.local/exportaciones/2026-11-02/recorrido-piezas/'+stage;await mkdir(dir,{recursive:true});
await build({entryPoints:[stage==='regression'?'frontend/qa/inspection-journey.regression.ts':'frontend/qa/inspection-journey.test.ts'],bundle:true,platform:'node',format:'esm',outfile:dir+'/test.mjs',external:['node:test','node:assert/strict'],logLevel:'warning'});
const result=spawnSync(process.execPath,['--max-old-space-size=192','--max-semi-space-size=4','--test',dir+'/test.mjs'],{encoding:'utf8'});process.stdout.write(result.stdout||'');process.stderr.write(result.stderr||'');process.exitCode=result.status??1;
