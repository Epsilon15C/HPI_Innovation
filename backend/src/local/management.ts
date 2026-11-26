import type { FastifyInstance } from 'fastify';
import { randomUUID } from 'node:crypto';
import { pool, transaction } from './store.js';
import { cleanCatalog, normalizeCatalog, usableCatalog } from './catalog.js';
import { httpError as reject, uuidIdParamsSchema as params } from './http-utils.js';
import {
  ComponentSealsSchema,
  ImportComponentsBodySchema,
  type ComponentSealsInput,
} from './schemas/component-catalog.js';

export const customFieldsSchema = {
  type: 'array',
  maxItems: 20,
  items: {
    type: 'object',
    additionalProperties: false,
    required: ['label', 'value'],
    properties: {
      label: { type: 'string', minLength: 1, maxLength: 80 },
      value: { type: 'string', maxLength: 1000 },
    },
  },
};
export function validateCustomFields(data: any) {
  if (!data.customFields) return;
  const labels = new Set<string>();
  for (const field of data.customFields) {
    field.label = field.label.trim();
    const key = normalizeCatalog(field.label);
    if (!key || labels.has(key)) reject('Cada campo adicional necesita una etiqueta diferente');
    labels.add(key);
  }
}
const str = (maxLength = 300) => ({ type: 'string', maxLength });
const componentFields = 'id,code,revision,data,updated_at AS "updatedAt"';
const componentSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['descripcion', 'marca', 'modelo', 'parte', 'aplicacion'],
  properties: {
    descripcion: { type: 'string', minLength: 1, maxLength: 300 },
    marca: { type: 'string', minLength: 1, maxLength: 250 },
    modelo: { type: 'string', minLength: 1, maxLength: 250 },
    parte: { type: 'string', minLength: 1, maxLength: 250 },
    aplicacion: { type: 'string', minLength: 1, maxLength: 300 },
  },
};
const machineSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['descripcion', 'marca', 'modelo'],
  properties: {
    descripcion: { type: 'string', minLength: 1, maxLength: 300 },
    marca: { type: 'string', minLength: 1, maxLength: 250 },
    modelo: { type: 'string', minLength: 1, maxLength: 250 },
  },
};
export function registerManagement(app: FastifyInstance) {
  const componentSelectFields = 'id,code,revision,data,seals,updated_at AS "updatedAt"';
  const sanitizeSeals = (raw: ComponentSealsInput | undefined): ComponentSealsInput => ({
    kitPn: cleanCatalog(raw?.kitPn || ''),
    items: (raw?.items || [])
      .map((item) => ({
        descripcion: cleanCatalog(item.descripcion || ''),
        partNumber: cleanCatalog(item.partNumber || ''),
        dimensions: cleanCatalog(item.dimensions || ''),
        quantity: Math.max(1, Math.min(999, Math.round(Number(item.quantity) || 1))),
      }))
      .filter((item) => item.descripcion || item.partNumber || item.dimensions)
      .map((item) => ({ ...item, descripcion: item.descripcion || 'SELLO' })),
  });
  app.get(
    '/api/local/component-catalog',
    async () =>
      (
        await pool.query(
          `SELECT ${componentSelectFields} FROM local_hpi.component_catalog ORDER BY data->>'descripcion',data->>'marca',data->>'modelo',id`,
        )
      ).rows,
  );
  app.put(
    '/api/local/component-catalog/:id',
    {
      schema: {
        params,
        body: {
          type: 'object',
          additionalProperties: false,
          required: ['expectedRevision', 'data'],
          properties: {
            expectedRevision: { type: 'integer', minimum: 0 },
            data: componentSchema,
            seals: ComponentSealsSchema,
          },
        },
      },
    },
    async (req) => {
      const { id } = req.params as { id: string },
        b = req.body as { expectedRevision: number; data: any; seals?: ComponentSealsInput },
        raw = b.data;
      const data = {
        descripcion: cleanCatalog(raw.descripcion),
        marca: cleanCatalog(raw.marca),
        modelo: cleanCatalog(raw.modelo),
        parte: cleanCatalog(raw.parte),
        aplicacion: cleanCatalog(raw.aplicacion),
      };
      if (!usableCatalog(data.descripcion))
        reject('Introduce una descripción válida para el componente');
      if (b.expectedRevision === 0) {
        if (!usableCatalog(data.marca)) reject('Introduce una marca válida para el componente');
        if (!usableCatalog(data.modelo)) reject('Introduce un modelo válido para el componente');
        if (!usableCatalog(data.parte))
          reject('Introduce un N° de parte válido para el componente');
        if (!usableCatalog(data.aplicacion))
          reject('Introduce una aplicación válida para el componente');
      }
      const signature = [
        normalizeCatalog(data.descripcion),
        normalizeCatalog(data.marca),
        normalizeCatalog(data.modelo),
        normalizeCatalog(data.parte),
        normalizeCatalog(data.aplicacion),
      ].join('|');
      const hasSeals = b.seals !== undefined;
      const seals = hasSeals ? sanitizeSeals(b.seals) : undefined;
      try {
        return await transaction(async (c) => {
          await c.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))', [
            'component-catalog:' + id,
          ]);
          const old = (
            await c.query(
              'SELECT revision FROM local_hpi.component_catalog WHERE id=$1 FOR UPDATE',
              [id],
            )
          ).rows[0];
          if ((old?.revision || 0) !== b.expectedRevision)
            reject('El componente cambió. Actualiza antes de guardar.', 409);
          return (
            await c.query(
              `INSERT INTO local_hpi.component_catalog(id,revision,signature,data,seals)
               VALUES($1,1,$2,$3,COALESCE($4::jsonb,'{"kitPn":"","items":[]}'::jsonb))
               ON CONFLICT(id) DO UPDATE SET
                 revision=component_catalog.revision+1,
                 signature=EXCLUDED.signature,
                 data=EXCLUDED.data,
                 seals=COALESCE($4::jsonb,component_catalog.seals),
                 updated_at=now()
               RETURNING ${componentSelectFields}`,
              [id, signature, data, hasSeals ? JSON.stringify(seals) : null],
            )
          ).rows[0];
        });
      } catch (e: any) {
        if (e.code === '23505')
          reject('Ya existe un componente con los mismos datos en el catálogo.', 409);
        throw e;
      }
    },
  );
  app.post(
    '/api/local/component-catalog/import',
    { schema: { body: ImportComponentsBodySchema } },
    async (req) => {
      const { entries } = req.body as {
        entries: Array<{ data: any; seals?: ComponentSealsInput }>;
      };
      return transaction(async (c) => {
        let created = 0;
        let updated = 0;
        for (const entry of entries) {
          const data = {
            descripcion: cleanCatalog(entry.data.descripcion),
            marca: cleanCatalog(entry.data.marca),
            modelo: cleanCatalog(entry.data.modelo),
            parte: cleanCatalog(entry.data.parte),
            aplicacion: cleanCatalog(entry.data.aplicacion),
          };
          if (!usableCatalog(data.descripcion)) continue;
          const signature = [
            normalizeCatalog(data.descripcion),
            normalizeCatalog(data.marca),
            normalizeCatalog(data.modelo),
            normalizeCatalog(data.parte),
            normalizeCatalog(data.aplicacion),
          ].join('|');
          const seals = sanitizeSeals(entry.seals);
          const existing = (
            await c.query<{ id: string }>(
              'SELECT id FROM local_hpi.component_catalog WHERE signature=$1 FOR UPDATE',
              [signature],
            )
          ).rows[0];
          if (!existing) {
            await c.query(
              `INSERT INTO local_hpi.component_catalog(id,revision,signature,data,seals)
               VALUES($1,1,$2,$3,$4::jsonb)`,
              [randomUUID(), signature, data, JSON.stringify(seals)],
            );
            created++;
          } else {
            await c.query(
              `UPDATE local_hpi.component_catalog
               SET data=$2, seals=$3::jsonb, revision=revision+1, updated_at=now()
               WHERE id=$1`,
              [existing.id, data, JSON.stringify(seals)],
            );
            updated++;
          }
        }
        const total = Number(
          (await c.query<{ n: string }>('SELECT count(*) AS n FROM local_hpi.component_catalog'))
            .rows[0].n,
        );
        return { imported: created + updated, created, updated, total };
      });
    },
  );
  app.get(
    '/api/local/machine-catalog',
    async () =>
      (
        await pool.query(
          `SELECT ${componentFields} FROM local_hpi.machine_catalog ORDER BY data->>'descripcion',data->>'marca',data->>'modelo',id`,
        )
      ).rows,
  );
  app.put(
    '/api/local/machine-catalog/:id',
    {
      schema: {
        params,
        body: {
          type: 'object',
          additionalProperties: false,
          required: ['expectedRevision', 'data'],
          properties: { expectedRevision: { type: 'integer', minimum: 0 }, data: machineSchema },
        },
      },
    },
    async (req) => {
      const { id } = req.params as { id: string },
        b = req.body as any,
        raw = b.data;
      const data = {
        descripcion: cleanCatalog(raw.descripcion),
        marca: cleanCatalog(raw.marca),
        modelo: cleanCatalog(raw.modelo),
      };
      if (!usableCatalog(data.descripcion))
        reject('Introduce una descripción válida para el equipo');
      if (!usableCatalog(data.marca)) reject('Introduce una marca válida para el equipo');
      if (!usableCatalog(data.modelo)) reject('Introduce un modelo válido para el equipo');
      const signature = [
        normalizeCatalog(data.descripcion),
        normalizeCatalog(data.marca),
        normalizeCatalog(data.modelo),
      ].join('|');
      try {
        return await transaction(async (c) => {
          await c.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))', [
            'machine-catalog:' + id,
          ]);
          const old = (
            await c.query('SELECT revision FROM local_hpi.machine_catalog WHERE id=$1 FOR UPDATE', [
              id,
            ])
          ).rows[0];
          if ((old?.revision || 0) !== b.expectedRevision)
            reject('El equipo cambió. Actualiza antes de guardar.', 409);
          return (
            await c.query(
              `INSERT INTO local_hpi.machine_catalog(id,revision,signature,data) VALUES($1,1,$2,$3) ON CONFLICT(id) DO UPDATE SET revision=machine_catalog.revision+1,signature=EXCLUDED.signature,data=EXCLUDED.data,updated_at=now() RETURNING ${componentFields}`,
              [id, signature, data],
            )
          ).rows[0];
        });
      } catch (e: any) {
        if (e.code === '23505')
          reject('Ya existe un equipo con los mismos datos en el catálogo.', 409);
        throw e;
      }
    },
  );
  app.delete('/api/local/component-catalog/:id', { schema: { params } }, async (req) => {
    const { id } = req.params as { id: string };
    try {
      const res = await pool.query(
        'DELETE FROM local_hpi.component_catalog WHERE id=$1 RETURNING id,code',
        [id],
      );
      if (!res.rowCount) reject('Componente no encontrado', 404);
      return { ok: true, id: res.rows[0].id, code: res.rows[0].code };
    } catch (e: any) {
      if (e.code === '23503')
        reject('No se puede eliminar el componente porque tiene registros vinculados.', 409);
      throw e;
    }
  });
  app.delete('/api/local/machine-catalog/:id', { schema: { params } }, async (req) => {
    const { id } = req.params as { id: string };
    try {
      const res = await pool.query(
        'DELETE FROM local_hpi.machine_catalog WHERE id=$1 RETURNING id,code',
        [id],
      );
      if (!res.rowCount) reject('Equipo no encontrado', 404);
      return { ok: true, id: res.rows[0].id, code: res.rows[0].code };
    } catch (e: any) {
      if (e.code === '23503')
        reject('No se puede eliminar el equipo porque tiene registros vinculados.', 409);
      throw e;
    }
  });
}
