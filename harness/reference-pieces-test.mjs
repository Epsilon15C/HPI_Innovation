import {build} from '../frontend/node_modules/esbuild/lib/main.js';
import {mkdir} from 'node:fs/promises';import {spawnSync} from 'node:child_process';
const stage=process.argv[2];if(!/^[a-z0-9-]+$/.test(stage))throw Error('stage required');
const dir='.local/exportaciones/2026-11-02/referencia-piezas/'+stage;await mkdir(dir,{recursive:true});
const regression=stage.startsWith('regression');
await build({entryPoints:regression?['frontend/qa/immersive-report.regression.ts','backend/tests/inspection-studio.test.ts','backend/tests/assembly-view.test.ts','backend/tests/client-projection.test.ts','backend/tests/point-photo-views.test.ts','backend/tests/assembly-references.test.ts']:stage.startsWith('zones')?['backend/tests/photo-reference-zones.test.ts']:['frontend/qa/reference-mechanical.test.ts'],bundle:true,platform:'node',format:'esm',outdir:dir,external:['node:test','node:assert/strict'],logLevel:'warning'});
const files=regression?['frontend/qa/immersive-report.regression.js','backend/tests/inspection-studio.test.js','backend/tests/assembly-view.test.js','backend/tests/client-projection.test.js','backend/tests/point-photo-views.test.js','backend/tests/assembly-references.test.js']:stage.startsWith('zones')?['photo-reference-zones.test.js']:['reference-mechanical.test.js'];
const result=spawnSync(process.execPath,['--max-old-space-size=192','--test',...files.map(f=>dir+'/'+f)],{encoding:'utf8'});process.stdout.write(result.stdout||'');process.stderr.write(result.stderr||'');process.exitCode=result.status??1;
