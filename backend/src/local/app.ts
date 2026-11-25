import Fastify from 'fastify';
import multipart from '@fastify/multipart';
import { resolve } from 'node:path';
import { pool } from './store.js';
import { resolveDataRoot } from './http-utils.js';
import { registerSavedEvaluations } from './saved-evaluations.js';
import { registerOverview } from './overview.js';
import { registerCustomers } from './customers.js';
import { registerManagement } from './management.js';
import { registerReportFiles } from './report-files.js';
import { registerMediaAssets } from './media-assets.js';
import { registerInspectionCases } from './inspection-cases.js';
import { registerConclusionGeneration } from './conclusion-generation.js';
import { registerWorkerAuth, type WorkerAuth } from './worker-auth.js';
import { registerClientDeliveries } from './client-deliveries.js';
import { registerClientPortals } from './client-portals.js';
import { registerCatalogRoutes } from './routes/catalog-routes.js';
import { registerTemplateRoutes } from './routes/template-routes.js';

export function buildApp(options: { rag?: any; auth?: WorkerAuth } = {}) {
  const dataRoot = resolveDataRoot();
  const publicBaseUrl = options.auth?.publicBaseUrl || 'http://127.0.0.1:5183';
  const app = Fastify({ logger: false, bodyLimit: 50 * 1024 * 1024, trustProxy: true });

  app.register(multipart, { limits: { files: 1, fileSize: 50 * 1024 * 1024 } });

  app.setErrorHandler((err: any, _req, reply) => {
    const code = err.statusCode || 500;
    reply
      .code(code)
      .send({ error: code >= 500 ? 'Fallo interno; no se confirmó la operación' : err.message });
    if (code >= 500) console.error(err);
  });

  if (options.auth) {
    registerWorkerAuth(app, options.auth);
  }

  registerClientDeliveries(app, { publicBaseUrl, dataRoot });
  registerClientPortals(app, { publicBaseUrl, dataRoot });
  registerSavedEvaluations(app);
  registerOverview(app);
  registerCustomers(app);
  registerManagement(app);
  registerReportFiles(app);
  registerMediaAssets(app);
  registerInspectionCases(app, { root: resolve(dataRoot, 'inspection-cases/v1') });
  registerConclusionGeneration(app);
  registerCatalogRoutes(app);
  registerTemplateRoutes(app, { dataRoot });

  app.get('/api/local/text-library', async () => []);

  app.get('/api/local/health', async () => {
    await pool.query('SELECT 1');
    return {
      status: 'ok',
      database: 'connected',
      mode: 'local',
      ai: Boolean(process.env.GEMINI_API_KEY) ? 'gemini' : 'disabled',
    };
  });

  return app;
}
