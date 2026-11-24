import type { FastifyInstance } from 'fastify';
import { pool } from '../store.js';
import { catalogKinds, cleanCatalog, normalizeCatalog, usableCatalog } from '../catalog.js';
import { httpError } from '../http-utils.js';

const catalogColumns =
  'id,kind,value,normalized,brand,brand_key AS "brandKey",occurrences,source_ots AS "sourceOts",origin,revision';

export function registerCatalogRoutes(app: FastifyInstance) {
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
      const b = req.body as { kind: string; value: string; brand?: string };
      const value = cleanCatalog(b.value);
      if (!usableCatalog(value)) {
        httpError('Introduce un valor válido');
      }
      const rawBrand = b.kind.startsWith('modelo_') ? cleanCatalog(b.brand || '') : '';
      const brand = usableCatalog(rawBrand) ? rawBrand : '';
      return (
        await pool.query(
          `INSERT INTO local_hpi.field_dictionary AS d(kind,value,normalized,brand,brand_key,origin) VALUES($1,$2,$3,$4,$5,'manual') ON CONFLICT(kind,normalized,brand_key) DO UPDATE SET value=d.value RETURNING ` +
            catalogColumns,
          [b.kind, value, normalizeCatalog(value), brand, normalizeCatalog(brand)],
        )
      ).rows[0];
    },
  );
}
