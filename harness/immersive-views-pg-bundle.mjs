import {build} from '../frontend/node_modules/esbuild/lib/main.js';
await build({entryPoints:['backend/tests/inspection-views-pg.ts'],bundle:true,platform:'node',format:'esm',outfile:'.local/exportaciones/2026-11-02/vistas-inmersivas/pg/service.mjs',external:['pg','fastify'],logLevel:'warning'});
