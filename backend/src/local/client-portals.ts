import type { FastifyInstance, FastifyRequest } from 'fastify';
import { randomBytes } from 'node:crypto';
import { pool, transaction } from './store.js';
import { readToken, sessionCookie, tokenHash, rejectAccess } from './worker-auth.js';
import { clientAsset, clientReportPackage, clientPdf } from './client-deliveries.js';
import { UUID_PATTERN as uuid, TOKEN_PATTERN as tokenPattern } from './http-utils.js';
import { extractProjectionMediaIds, sendMediaAsset } from './media-assets.js';
const missing = (): never =>
  rejectAccess('El panel no está disponible o el acceso ha vencido', 404);
const linkFields =
  'id,created_at AS "createdAt",expires_at AS "expiresAt",revoked_at AS "revokedAt"';

export function registerClientPortals(
  app: FastifyInstance,
  options: { publicBaseUrl: string; dataRoot: string },
) {
  const secure = new URL(options.publicBaseUrl).protocol === 'https:';
  async function access(req: FastifyRequest) {
    const portalId = (req.params as any).portalId;
    if (!new RegExp(uuid).test(portalId || '')) missing();
    const token = readToken(req, 'hpi_portal');
    if (!token) rejectAccess('Abre el enlace de tu panel');
    const found = (
      await pool.query(
        `SELECT p.id,c.data->>'name' AS name FROM local_hpi.client_portal_sessions s
   JOIN local_hpi.client_portal_links l ON l.id=s.link_id JOIN local_hpi.client_portals p ON p.id=l.portal_id
   JOIN local_hpi.customers c ON c.id=p.customer_id WHERE s.token_hash=$1 AND p.id=$2 AND s.expires_at>now()
   AND l.expires_at>now() AND l.revoked_at IS NULL`,
        [tokenHash(token), portalId],
      )
    ).rows[0];
    if (!found) missing();
    return found;
  }
  async function delivered(req: FastifyRequest) {
    const portal = await access(req),
      id = (req.params as any).deliveryId;
    if (!new RegExp(uuid).test(id || '')) missing();
    const row = (
      await pool.query(
        `SELECT d.*,f.bytes,f.filename FROM local_hpi.client_portal_deliveries m
   JOIN local_hpi.client_deliveries d ON d.id=m.delivery_id JOIN local_hpi.saved_evaluations ev ON ev.id=d.report_id AND ev.deleted_at IS NULL JOIN local_hpi.report_files f ON f.id=d.pdf_id
   WHERE m.portal_id=$1 AND d.id=$2 AND d.revoked_at IS NULL`,
        [portal.id, id],
      )
    ).rows[0];
    if (!row) missing();
    return row;
  }
  app.post(
    '/api/local/deliveries/:id/portal',
    {
      schema: {
        body: {
          type: 'object',
          additionalProperties: false,
          required: ['customerId'],
          properties: { customerId: { type: 'string', pattern: uuid } },
        },
      },
    },
    async (req) =>
      transaction(async (c) => {
        const id = (req.params as any).id,
          customerId = (req.body as any).customerId;
        if (!new RegExp(uuid).test(id)) missing();
        if (
          !(await c.query('SELECT id FROM local_hpi.customers WHERE id=$1', [customerId])).rowCount
        )
          rejectAccess('Selecciona una ficha de cliente existente', 404);
        // Serializa el vínculo con la revocación de la misma entrega.
        const d = (
          await c.query(
            'SELECT id FROM local_hpi.client_deliveries WHERE id=$1 AND revoked_at IS NULL FOR UPDATE',
            [id],
          )
        ).rows[0];
        if (!d) missing();
        await c.query(
          'INSERT INTO local_hpi.client_portals(customer_id) VALUES($1) ON CONFLICT(customer_id) DO NOTHING',
          [customerId],
        );
        const portal = (
          await c.query('SELECT id FROM local_hpi.client_portals WHERE customer_id=$1', [
            customerId,
          ])
        ).rows[0];
        await c.query(
          'INSERT INTO local_hpi.client_portal_deliveries(delivery_id,portal_id,issued_by) VALUES($1,$2,$3) ON CONFLICT(delivery_id) DO NOTHING',
          [id, portal.id, (req as any).workerName || 'local'],
        );
        const membership = (
          await c.query(
            'SELECT portal_id FROM local_hpi.client_portal_deliveries WHERE delivery_id=$1',
            [id],
          )
        ).rows[0];
        if (membership.portal_id !== portal.id)
          rejectAccess('Esta entrega ya pertenece al panel de otro cliente', 409);
        return { portalId: portal.id };
      }),
  );
  app.get('/api/local/client-portals/customer/:customerId', async (req) => {
    const id = (req.params as any).customerId;
    if (!new RegExp(uuid).test(id)) missing();
    const p = (
      await pool.query('SELECT id FROM local_hpi.client_portals WHERE customer_id=$1', [id])
    ).rows[0];
    return {
      portalId: p?.id || null,
      links: p
        ? (
            await pool.query(
              `SELECT ${linkFields} FROM local_hpi.client_portal_links WHERE portal_id=$1 ORDER BY created_at DESC,id DESC`,
              [p.id],
            )
          ).rows
        : [],
    };
  });
  app.post(
    '/api/local/client-portals/:portalId/links',
    {
      schema: {
        body: {
          type: 'object',
          additionalProperties: false,
          required: ['token', 'requestKey', 'expiresDays'],
          properties: {
            token: { type: 'string', pattern: tokenPattern },
            requestKey: { type: 'string', pattern: uuid },
            expiresDays: { enum: [7, 30, 90] },
          },
        },
      },
    },
    async (req, reply) => {
      const id = (req.params as any).portalId,
        b = req.body as any;
      if (!new RegExp(uuid).test(id)) missing();
      const result = await transaction(async (c) => {
        await c.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))', [
          'portal-link:' + b.requestKey,
        ]);
        const previous = (
          await c.query(
            'SELECT *,extract(epoch FROM expires_at-created_at)/86400 AS days FROM local_hpi.client_portal_links WHERE request_key=$1',
            [b.requestKey],
          )
        ).rows[0];
        if (previous) {
          if (
            previous.portal_id !== id ||
            previous.token_hash !== tokenHash(b.token) ||
            Number(previous.days) !== b.expiresDays
          )
            rejectAccess('La petición ya identifica otro acceso', 409);
          return { id: previous.id, created: false };
        }
        if (!(await c.query('SELECT id FROM local_hpi.client_portals WHERE id=$1', [id])).rowCount)
          missing();
        const row = (
          await c.query(
            `INSERT INTO local_hpi.client_portal_links(portal_id,request_key,token_hash,issued_by,expires_at) VALUES($1,$2,$3,$4,now()+$5*interval '1 day') RETURNING id`,
            [
              id,
              b.requestKey,
              tokenHash(b.token),
              (req as any).workerName || 'local',
              b.expiresDays,
            ],
          )
        ).rows[0];
        return { id: row.id, created: true };
      });
      const row = (
        await pool.query(`SELECT ${linkFields} FROM local_hpi.client_portal_links WHERE id=$1`, [
          result.id,
        ])
      ).rows[0];
      return reply
        .code(result.created ? 201 : 200)
        .send({ ...row, clientBaseUrl: options.publicBaseUrl + '/cliente/panel/' });
    },
  );
  app.post('/api/local/client-portal-links/:id/revoke', async (req) => {
    const id = (req.params as any).id;
    if (!new RegExp(uuid).test(id)) missing();
    const row = (
      await pool.query(
        `UPDATE local_hpi.client_portal_links SET revoked_at=coalesce(revoked_at,now()) WHERE id=$1 RETURNING ${linkFields}`,
        [id],
      )
    ).rows[0];
    if (!row) missing();
    return row;
  });
  app.post(
    '/api/client-portal/session',
    {
      schema: {
        body: {
          type: 'object',
          additionalProperties: false,
          required: ['token'],
          properties: { token: { type: 'string', pattern: tokenPattern } },
        },
      },
    },
    async (req, reply) => {
      const link = (
        await pool.query(
          'SELECT id,portal_id,expires_at FROM local_hpi.client_portal_links WHERE token_hash=$1 AND expires_at>now() AND revoked_at IS NULL',
          [tokenHash((req.body as any).token)],
        )
      ).rows[0];
      if (!link) missing();
      const token = randomBytes(32).toString('base64url'),
        seconds = Math.max(
          1,
          Math.min(86400, (new Date(link.expires_at).getTime() - Date.now()) / 1000),
        );
      await pool.query(
        "INSERT INTO local_hpi.client_portal_sessions(token_hash,link_id,expires_at) VALUES($1,$2,now()+$3*interval '1 second')",
        [tokenHash(token), link.id, Math.floor(seconds)],
      );
      sessionCookie(
        reply,
        'hpi_portal',
        token,
        seconds,
        secure,
        '/api/client-portal/' + link.portal_id + '/',
      );
      return { portalId: link.portal_id };
    },
  );
  app.get(
    '/api/client-portal/:portalId/reports',
    {
      schema: {
        querystring: {
          type: 'object',
          additionalProperties: false,
          properties: {
            ot: { type: 'string', maxLength: 100 },
            page: { type: 'integer', minimum: 1, maximum: 100000 },
          },
        },
      },
    },
    async (req) => {
      const portal = await access(req),
        q = req.query as { ot?: string; page?: number },
        ot = (q.ot || '')
          .trim()
          .replace(/^OT[\s-]*/i, '')
          .replace(/[^\p{L}\p{N}]/gu, '')
          .toLowerCase(),
        page = q.page || 1;
      const result = (
        await pool.query(
          `WITH entries AS (
   SELECT DISTINCT ON(d.report_id,d.revision) d.id,d.revision,d.created_at AS "createdAt",
   d.projection->>'ot' AS ot,d.projection->>'documentCode' AS "documentCode",d.projection->>'descripcion' AS description
   FROM local_hpi.client_portal_deliveries m JOIN local_hpi.client_deliveries d ON d.id=m.delivery_id JOIN local_hpi.saved_evaluations ev ON ev.id=d.report_id AND ev.deleted_at IS NULL
   WHERE m.portal_id=$1 AND d.revoked_at IS NULL ORDER BY d.report_id,d.revision,d.created_at DESC,d.id DESC
  ), filtered AS (SELECT * FROM entries WHERE strpos(lower(regexp_replace(coalesce(ot,''),'[^a-zA-Z0-9]','','g')),$2)>0)
  SELECT (SELECT count(*)::int FROM filtered) AS total,coalesce((SELECT jsonb_agg(p) FROM
  (SELECT * FROM filtered ORDER BY "createdAt" DESC,id DESC LIMIT 12 OFFSET $3) p),'[]'::jsonb) AS items`,
          [portal.id, ot, (page - 1) * 12],
        )
      ).rows[0];
      return { portalId: portal.id, clientName: portal.name, page, pageSize: 12, ...result };
    },
  );
  const base = '/api/client-portal/:portalId/deliveries/:deliveryId';
  app.get(base + '/report', async (req) => {
    const d = await delivered(req),
      p = req.params as any;
    return clientReportPackage(d, '/api/client-portal/' + p.portalId + '/deliveries/' + d.id);
  });
  app.get(base + '/pdf', async (req, reply) =>
    clientPdf(await delivered(req), reply, Boolean((req.query as any)?.download)),
  );
  app.get(base + '/assets/:name', async (req, reply) => {
    await delivered(req);
    return clientAsset(options.dataRoot, (req.params as any).name, reply);
  });
  app.get(base + '/media/:assetId', async (req, reply) => {
    const d = await delivered(req);
    return sendMediaAsset(
      (req.params as any).assetId,
      reply,
      extractProjectionMediaIds(d.projection),
    );
  });
}
