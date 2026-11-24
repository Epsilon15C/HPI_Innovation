import Fastify from 'fastify';
import multipart from '@fastify/multipart';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { pool, transaction } from './store.js';
import { validateContent, renderReport, snapshotHash } from './domain.js';
import { catalogKinds, cleanCatalog, normalizeCatalog, usableCatalog } from './catalog.js';
import { registerSavedEvaluations } from './saved-evaluations.js';
import { registerOverview } from './overview.js';
import { buildTextLibrary } from './text-library.js';
import { registerCustomers } from './customers.js';
import { registerManagement } from './management.js';
import { registerReportFiles } from './report-files.js';
import { registerInspectionCases } from './inspection-cases.js';
import { registerConclusionGeneration } from './conclusion-generation.js';
import { registerWorkerAuth, type WorkerAuth } from './worker-auth.js';
import { registerClientDeliveries } from './client-deliveries.js';
import { registerClientPortals } from './client-portals.js';
const catalogColumns =
  'id,kind,value,normalized,brand,brand_key AS "brandKey",occurrences,source_ots AS "sourceOts",origin,revision';
const uuid = '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
const params = {
  type: 'object',
  required: ['id'],
  properties: { id: { type: 'string', pattern: uuid } },
} as const;
const validRevision = { type: 'integer', minimum: 1 } as const;
function fail(message: string, statusCode = 400): never {
  throw Object.assign(new Error(message), { statusCode });
}
const dataRoot = resolve(process.env.DATA_DIR || '.local/data');
async function bytes(path: string) {
  const full = resolve(dataRoot, path);
  if (!full.startsWith(dataRoot + sep)) fail('Ruta inválida');
  return readFile(full);
}
export function buildApp(options: { rag?: any; auth?: WorkerAuth } = {}) {
  const app = Fastify({ logger: false, bodyLimit: 50 * 1024 * 1024, trustProxy: true });
  if (options.auth) registerWorkerAuth(app, options.auth);
  registerClientDeliveries(app, {
    publicBaseUrl: options.auth?.publicBaseUrl || 'http://127.0.0.1:5183',
    dataRoot,
  });
  registerClientPortals(app, {
    publicBaseUrl: options.auth?.publicBaseUrl || 'http://127.0.0.1:5183',
    dataRoot,
  });
  registerSavedEvaluations(app);
  registerOverview(app);
  registerCustomers(app);
  registerManagement(app);
  registerReportFiles(app);
  registerInspectionCases(app, { root: resolve(dataRoot, 'inspection-cases/v1') });
  registerConclusionGeneration(app);
  app.get('/api/local/text-library', async () => []);
  app.register(multipart, { limits: { files: 1, fileSize: 50 * 1024 * 1024 } });
  app.setErrorHandler((err: any, _req, reply) => {
    const code = err.statusCode || 500;
    reply
      .code(code)
      .send({ error: code >= 500 ? 'Fallo interno; no se confirmó la operación' : err.message });
    if (code >= 500) console.error(err);
  });
  app.get('/api/local/health', async () => {
    await pool.query('SELECT 1');
    return {
      status: 'ok',
      database: 'connected',
      mode: 'local',
      ai: Boolean(process.env.GEMINI_API_KEY) ? 'gemini' : 'disabled',
    };
  });
  app.get(
    '/api/local/catalog',
    async () =>
      (
        await pool.query(
          'SELECT ' +
            catalogColumns +
            ' FROM local_hpi.field_dictionary ORDER BY occurrences DESC,value,brand,id',
        )
      ).rows,
  );
  app.post(
    '/api/local/catalog',
    {
      schema: {
        body: {
          type: 'object',
          additionalProperties: false,
          required: ['kind', 'value'],
          properties: {
            kind: { enum: catalogKinds },
            value: { type: 'string', minLength: 1, maxLength: 250 },
            brand: { type: 'string', maxLength: 250 },
          },
        },
      },
    },
    async (req) => {
      const b = req.body as { kind: string; value: string; brand?: string },
        value = cleanCatalog(b.value);
      if (!usableCatalog(value)) fail('Introduce un valor válido');
      const rawBrand = b.kind.startsWith('modelo_') ? cleanCatalog(b.brand || '') : '',
        brand = usableCatalog(rawBrand) ? rawBrand : '';
      return (
        await pool.query(
          `INSERT INTO local_hpi.field_dictionary AS d(kind,value,normalized,brand,brand_key,origin) VALUES($1,$2,$3,$4,$5,'manual') ON CONFLICT(kind,normalized,brand_key) DO UPDATE SET value=d.value RETURNING ` +
            catalogColumns,
          [b.kind, value, normalizeCatalog(value), brand, normalizeCatalog(brand)],
        )
      ).rows[0];
    },
  );
  app.get('/api/local/report-template/ot2321', async (_req, reply) => {
    try {
      return reply.type('application/json').send(await bytes('original-preview/manifest.json'));
    } catch (error: any) {
      if (error.code === 'ENOENT')
        fail('Preparar primero los recursos privados del formato original', 503);
      throw error;
    }
  });
  app.get(
    '/api/local/report-template/ot2321/assets/:name',
    {
      schema: {
        params: {
          type: 'object',
          required: ['name'],
          properties: {
            name: {
              type: 'string',
              pattern:
                '^((header|footer|cover|dimensions|signature-left|signature-right|arrival|diagram-camisa|diagram-vastago|diagram-tapa|diagram-piston|source-[1-6]|component-[0-3]-photo-[0-3])\\.png|diagram-intermedio\\.jpeg)$',
            },
          },
        },
      },
    },
    async (req, reply) => {
      try {
        return reply
          .header('X-Content-Type-Options', 'nosniff')
          .type((req.params as any).name.endsWith('.jpeg') ? 'image/jpeg' : 'image/png')
          .send(await bytes('original-preview/' + (req.params as any).name));
      } catch (error: any) {
        if (error.code === 'ENOENT') fail('Recurso del formato no encontrado', 404);
        throw error;
      }
    },
  );
  return app;
}
