import type { FastifyInstance } from 'fastify';
import { pool, transaction } from './store.js';
import { cleanCatalog, normalizeCatalog, usableCatalog } from './catalog.js';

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
const reject = (message: string, statusCode = 400): never => {
  throw Object.assign(new Error(message), { statusCode });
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
const uuid = '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
const params = {
  type: 'object',
  required: ['id'],
  additionalProperties: false,
  properties: { id: { type: 'string', pattern: uuid } },
};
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
  app.get(
    '/api/local/component-catalog',
    async () =>
      (
        await pool.query(
          `SELECT ${componentFields} FROM local_hpi.component_catalog ORDER BY data->>'descripcion',data->>'marca',data->>'modelo',id`,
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
          properties: { expectedRevision: { type: 'integer', minimum: 0 }, data: componentSchema },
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
        parte: cleanCatalog(raw.parte),
        aplicacion: cleanCatalog(raw.aplicacion),
      };
      if (!usableCatalog(data.descripcion))
        reject('Introduce una descripción válida para el componente');
      if (!usableCatalog(data.marca)) reject('Introduce una marca válida para el componente');
      if (!usableCatalog(data.modelo)) reject('Introduce un modelo válido para el componente');
      if (!usableCatalog(data.parte)) reject('Introduce un N° de parte válido para el componente');
      if (!usableCatalog(data.aplicacion))
        reject('Introduce una aplicación válida para el componente');
      const signature = [
        normalizeCatalog(data.descripcion),
        normalizeCatalog(data.marca),
        normalizeCatalog(data.modelo),
        normalizeCatalog(data.parte),
        normalizeCatalog(data.aplicacion),
      ].join('|');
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
              `INSERT INTO local_hpi.component_catalog(id,revision,signature,data) VALUES($1,1,$2,$3) ON CONFLICT(id) DO UPDATE SET revision=component_catalog.revision+1,signature=EXCLUDED.signature,data=EXCLUDED.data,updated_at=now() RETURNING ${componentFields}`,
              [id, signature, data],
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
  app.put(
    '/api/local/catalog/:id',
    {
      schema: {
        params,
        body: {
          type: 'object',
          additionalProperties: false,
          required: ['expectedRevision', 'value', 'brand'],
          properties: {
            expectedRevision: { type: 'integer', minimum: 1 },
            value: { type: 'string', minLength: 1, maxLength: 250 },
            brand: str(250),
          },
        },
      },
    },
    async (req) => {
      const { id } = req.params as { id: string },
        b = req.body as any,
        value = cleanCatalog(b.value);
      if (!usableCatalog(value)) reject('Introduce un valor válido');
      try {
        return await transaction(async (c) => {
          const old = (
            await c.query(
              'SELECT kind,revision FROM local_hpi.field_dictionary WHERE id=$1 FOR UPDATE',
              [id],
            )
          ).rows[0];
          if (!old) reject('Valor no encontrado', 404);
          if (old.revision !== b.expectedRevision)
            reject('El valor cambió. Actualiza el diccionario.', 409);
          const brand = old.kind.startsWith('modelo_') ? cleanCatalog(b.brand) : '';
          return (
            await c.query(
              `UPDATE local_hpi.field_dictionary SET value=$2,normalized=$3,brand=$4,brand_key=$5,revision=revision+1 WHERE id=$1 RETURNING id,kind,value,normalized,brand,brand_key AS "brandKey",revision,occurrences,source_ots AS "sourceOts",origin`,
              [id, value, normalizeCatalog(value), brand, normalizeCatalog(brand)],
            )
          ).rows[0];
        });
      } catch (e: any) {
        if (e.code === '23505') reject('Ese valor ya existe en el diccionario', 409);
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
