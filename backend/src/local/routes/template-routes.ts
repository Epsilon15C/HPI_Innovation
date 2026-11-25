import type { FastifyInstance } from 'fastify';
import { httpError, readSafeDataFile } from '../http-utils.js';

const templateAssetPattern =
  '^((header|footer|cover|dimensions|signature-left|signature-right|arrival|diagram-camisa|diagram-vastago|diagram-tapa|diagram-piston|source-[1-6]|component-[0-3]-photo-[0-3])\\.png|diagram-intermedio\\.jpeg)$';

export function registerTemplateRoutes(app: FastifyInstance, options: { dataRoot: string }) {
  app.get('/api/local/report-template/ot2321', async (_req, reply) => {
    try {
      const content = await readSafeDataFile(options.dataRoot, 'original-preview/manifest.json');
      return reply.type('application/json').send(content);
    } catch (error: any) {
      if (error.code === 'ENOENT') {
        httpError('Preparar primero los recursos privados del formato original', 503);
      }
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
            name: { type: 'string', pattern: templateAssetPattern },
          },
        },
      },
    },
    async (req, reply) => {
      const name = (req.params as { name: string }).name;
      try {
        const content = await readSafeDataFile(options.dataRoot, 'original-preview/' + name);
        return reply
          .header('X-Content-Type-Options', 'nosniff')
          .type(name.endsWith('.jpeg') ? 'image/jpeg' : 'image/png')
          .send(content);
      } catch (error: any) {
        if (error.code === 'ENOENT') {
          httpError('Recurso del formato no encontrado', 404);
        }
        throw error;
      }
    },
  );
}
