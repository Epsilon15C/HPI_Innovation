import type { FastifyInstance } from 'fastify';
import { pool, transaction } from './store.js';
import { cleanCatalog, normalizeCatalog, usableCatalog } from './catalog.js';
import { customFieldsSchema, validateCustomFields } from './management.js';
const reject = (message: string, statusCode = 400): never => {
  throw Object.assign(new Error(message), { statusCode });
};
const uuid = '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
const params = {
  type: 'object',
  required: ['id'],
  additionalProperties: false,
  properties: { id: { type: 'string', pattern: uuid } },
};
const str = (maxLength = 300) => ({ type: 'string', maxLength });
const fields = 'id,code,revision,data,updated_at AS "updatedAt"';
const contact = {
  type: 'object',
  additionalProperties: false,
  required: ['id', 'name', 'email', 'phone'],
  properties: { id: { type: 'string', pattern: uuid }, name: str(), email: str(), phone: str(60) },
};
const customer = {
  type: 'object',
  additionalProperties: false,
  required: ['name', 'atencion', 'ruc', 'address', 'contacts'],
  properties: {
    name: { type: 'string', minLength: 1, maxLength: 300 },
    ruc: str(11),
    address: str(500),
    atencion: { type: 'string', minLength: 1, maxLength: 300 },
    contacts: { type: 'array', maxItems: 30, items: contact },
    notes: str(4000),
    customFields: customFieldsSchema,
  },
};

export function registerCustomers(app: FastifyInstance) {
  app.get(
    '/api/local/customers',
    async () =>
      (await pool.query(`SELECT ${fields} FROM local_hpi.customers ORDER BY data->>'name',id`))
        .rows,
  );
  app.put(
    '/api/local/customers/:id',
    {
      schema: {
        params,
        body: {
          type: 'object',
          additionalProperties: false,
          required: ['expectedRevision', 'data'],
          properties: { expectedRevision: { type: 'integer', minimum: 0 }, data: customer },
        },
      },
    },
    async (req) => {
      const { id } = req.params as { id: string },
        b = req.body as any,
        d = b.data;
      d.name = cleanCatalog(d.name);
      if (!usableCatalog(d.name)) reject('Introduce una razón social válida');
      d.ruc = (d.ruc || '').trim();
      if (d.ruc && !/^\d{11}$/.test(d.ruc)) reject('El RUC debe tener 11 dígitos');
      d.address = (d.address || '').trim();
      d.atencion = cleanCatalog(d.atencion || '');
      if (!usableCatalog(d.atencion)) reject('Introduce un nombre válido para Atención Sr.');
      validateCustomFields(d);
      if (new Set(d.contacts.map((c: any) => c.id)).size !== d.contacts.length)
        reject('Contacto duplicado');
      for (const c of d.contacts) {
        c.name = c.name.trim();
        c.email = c.email.trim();
        c.phone = c.phone.trim();
        if (!c.name) reject('Falta nombre del contacto');
        if (c.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email))
          reject('Revisa el correo del contacto');
      }
      const signature = [normalizeCatalog(d.name), normalizeCatalog(d.atencion)].join('|');
      try {
        return await transaction(async (c) => {
          await c.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))', [
            'customers-write',
          ]);
          const old = (
            await c.query('SELECT revision FROM local_hpi.customers WHERE id=$1 FOR UPDATE', [id])
          ).rows[0];
          if ((old?.revision || 0) !== b.expectedRevision)
            reject('El cliente cambió. Actualiza antes de guardar.', 409);
          const existing = (
            await c.query('SELECT id,data FROM local_hpi.customers WHERE id<>$1', [id])
          ).rows;
          if (
            existing.some(
              (row: any) =>
                [
                  normalizeCatalog(row.data?.name || ''),
                  normalizeCatalog(row.data?.atencion || ''),
                ].join('|') === signature,
            )
          )
            reject('Ya existe un cliente con la misma razón social y Atención Sr.', 409);
          return (
            await c.query(
              `INSERT INTO local_hpi.customers(id,revision,data) VALUES($1,1,$2) ON CONFLICT(id) DO UPDATE SET revision=customers.revision+1,data=EXCLUDED.data,updated_at=now() RETURNING ${fields}`,
              [id, d],
            )
          ).rows[0];
        });
      } catch (e: any) {
        if (e.code === '23505')
          reject('Ese RUC ya está registrado. Selecciona el cliente existente.', 409);
        throw e;
      }
    },
  );
  app.delete('/api/local/customers/:id', { schema: { params } }, async (req) => {
    const { id } = req.params as { id: string };
    try {
      const res = await pool.query(
        'DELETE FROM local_hpi.customers WHERE id=$1 RETURNING id,code',
        [id],
      );
      if (!res.rowCount) reject('Cliente no encontrado', 404);
      return { ok: true, id: res.rows[0].id, code: res.rows[0].code };
    } catch (e: any) {
      if (e.code === '23503')
        reject('No se puede eliminar el cliente porque tiene registros vinculados.', 409);
      throw e;
    }
  });
}
