import { existsSync } from 'node:fs';
import { buildApp } from './app.js';
import { pool, migrate, seed } from './store.js';
import { loadWorkerAuth } from './worker-auth.js';
import { loadProviderSettings } from './provider-registry.js';
const auth = await loadWorkerAuth(
  process.env.WORKER_AUTH_FILE || '/run/hpi-auth/worker.json',
  process.env.PUBLIC_BASE_URL || 'http://127.0.0.1:5183',
);
await migrate();
const path = process.env.SEED_PATH || '/data/seed.json';
if (existsSync(path)) await seed(path);
const providers = await loadProviderSettings();
const app = buildApp({ auth });
if (providers.configuration.source === 'invalid')
  console.warn('Configuración de proveedores inválida; funciones externas deshabilitadas.');
await app.listen({ host: '0.0.0.0', port: 3000 });
console.log(
  'HPI local listo; ERP externo desactivado. Clasificadores sujetos a configuración explícita.',
);
for (const sig of ['SIGINT', 'SIGTERM'])
  process.on(sig, async () => {
    await app.close();
    await pool.end();
    process.exit(0);
  });
