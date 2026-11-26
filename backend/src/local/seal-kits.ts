import type { FastifyInstance } from 'fastify';
import type { PoolClient } from 'pg';
import { pool, transaction } from './store.js';
import { httpError as reject, uuidIdParamsSchema as params } from './http-utils.js';
import {
  ImportSealKitsBodySchema,
  LookupSealKitsQuerySchema,
  SaveSealKitBodySchema,
  type SealKitDataInput as SealKitData,
} from './schemas/seal-kits.js';

interface SealKit {
  id: string;
  code: string;
  revision: number;
  updatedAt: string;
  data: SealKitData;
}

interface SealKitLookupResponse {
  matchType: 'exact_pn' | 'fallback_model' | 'search' | 'none';
  matches: SealKit[];
}

function normalizePartNumber(value: string | undefined | null): string {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
}

function normalizeSealText(value: string | undefined | null): string {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function sealKitSignature(data: SealKitData): string {
  const pnNorm = normalizePartNumber(data.cylinderPn);
  if (pnNorm) return `pn:${pnNorm}`;
  const kitNorm = normalizePartNumber(data.kitPn);
  const compNorm = normalizeSealText(data.componentName);
  const modelNorm = normalizeSealText(data.model);
  const brandNorm = normalizeSealText(data.brand);
  if (kitNorm) return `kit:${kitNorm}|${modelNorm}|${compNorm}`;
  return `desc:${compNorm}|${modelNorm}|${brandNorm}`;
}

function filterSealCatalog(rows: SealKit[], query: string): SealKit[] {
  const raw = query.trim();
  if (!raw) return rows;
  const textNeedle = normalizeSealText(raw);
  const pnNeedle = normalizePartNumber(raw);
  return rows.filter((row) => {
    const d = row.data;
    if (
      normalizeSealText(
        `${row.code} ${d.cylinderPn} ${d.kitPn} ${d.componentName} ${d.model} ${d.brand}`,
      ).includes(textNeedle)
    ) {
      return true;
    }
    if (
      pnNeedle &&
      (normalizePartNumber(d.cylinderPn).includes(pnNeedle) ||
        normalizePartNumber(d.kitPn).includes(pnNeedle))
    ) {
      return true;
    }
    return d.items.some(
      (item) =>
        normalizeSealText(`${item.descripcion} ${item.partNumber} ${item.dimensions}`).includes(
          textNeedle,
        ) || (pnNeedle && normalizePartNumber(item.partNumber).includes(pnNeedle)),
    );
  });
}

type SealKitRow = {
  id: string;
  code: string;
  revision: number;
  updatedAt: string;
  cylinderPn: string;
  kitPn: string;
  componentName: string;
  model: string;
  brand: string;
  items: SealKitData['items'];
};

const SELECT_COLS = `id, code, revision, updated_at AS "updatedAt",
  cylinder_pn AS "cylinderPn", kit_pn AS "kitPn",
  component_name AS "componentName", model, brand, items`;

function toSealKit(row: SealKitRow): SealKit {
  return {
    id: row.id,
    code: row.code,
    revision: row.revision,
    updatedAt: row.updatedAt,
    data: {
      cylinderPn: row.cylinderPn || '',
      kitPn: row.kitPn || '',
      componentName: row.componentName || '',
      model: row.model || '',
      brand: row.brand || '',
      items: Array.isArray(row.items) ? row.items : [],
    },
  };
}

function sanitizeKitData(input: SealKitData): SealKitData {
  const clean = (s: string) => s.replace(/\s+/g, ' ').trim();
  const data: SealKitData = {
    cylinderPn: clean(input.cylinderPn || ''),
    kitPn: clean(input.kitPn || ''),
    componentName: clean(input.componentName || ''),
    model: clean(input.model || ''),
    brand: clean(input.brand || ''),
    items: (input.items || []).map((item) => ({
      descripcion: clean(item.descripcion || 'SELLO') || 'SELLO',
      partNumber: clean(item.partNumber || ''),
      dimensions: clean(item.dimensions || ''),
      quantity: Math.max(1, Math.min(999, Math.round(Number(item.quantity) || 1))),
    })),
  };
  if (!data.cylinderPn && !data.kitPn && !data.componentName && !data.model) {
    reject('Indica al menos el P/N del cilindro, P/N del kit o la descripción/modelo.', 400);
  }
  return data;
}

async function upsertBySignature(
  c: PoolClient,
  input: SealKitData,
): Promise<{ kit: SealKit; created: boolean }> {
  const data = sanitizeKitData(input);
  const signature = sealKitSignature(data);
  const cylinderPnNorm = normalizePartNumber(data.cylinderPn);
  const kitPnNorm = normalizePartNumber(data.kitPn);

  const existing = (
    await c.query<{ id: string }>(
      'SELECT id FROM local_hpi.seal_kits WHERE signature = $1 FOR UPDATE',
      [signature],
    )
  ).rows[0];

  if (!existing) {
    const inserted = (
      await c.query<SealKitRow>(
        `INSERT INTO local_hpi.seal_kits(
          signature, cylinder_pn, cylinder_pn_norm, kit_pn, kit_pn_norm,
          component_name, model, brand, items
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb)
        RETURNING ${SELECT_COLS}`,
        [
          signature,
          data.cylinderPn,
          cylinderPnNorm,
          data.kitPn,
          kitPnNorm,
          data.componentName,
          data.model,
          data.brand,
          JSON.stringify(data.items),
        ],
      )
    ).rows[0];
    return { kit: toSealKit(inserted), created: true };
  }

  const updated = (
    await c.query<SealKitRow>(
      `UPDATE local_hpi.seal_kits
       SET cylinder_pn=$2, cylinder_pn_norm=$3, kit_pn=$4, kit_pn_norm=$5,
           component_name=$6, model=$7, brand=$8, items=$9::jsonb,
           revision=revision+1, updated_at=now()
       WHERE id=$1
       RETURNING ${SELECT_COLS}`,
      [
        existing.id,
        data.cylinderPn,
        cylinderPnNorm,
        data.kitPn,
        kitPnNorm,
        data.componentName,
        data.model,
        data.brand,
        JSON.stringify(data.items),
      ],
    )
  ).rows[0];
  return { kit: toSealKit(updated), created: false };
}

export function registerSealKits(app: FastifyInstance) {
  app.get('/api/local/seal-kits', async () => {
    const rows = (
      await pool.query<SealKitRow>(
        `SELECT ${SELECT_COLS}
         FROM local_hpi.seal_kits
         ORDER BY (cylinder_pn_norm = '') ASC, cylinder_pn ASC, component_name ASC, code ASC`,
      )
    ).rows;
    return rows.map(toSealKit);
  });

  app.get(
    '/api/local/seal-kits/lookup',
    { schema: { querystring: LookupSealKitsQuerySchema } },
    async (req): Promise<SealKitLookupResponse> => {
      const { pn, model, brand, q } = req.query as {
        pn?: string;
        model?: string;
        brand?: string;
        q?: string;
      };

      const pnNorm = normalizePartNumber(pn);
      if (pnNorm && !q?.trim()) {
        const exact = (
          await pool.query<SealKitRow>(
            `SELECT ${SELECT_COLS}
             FROM local_hpi.seal_kits
             WHERE cylinder_pn_norm = $1
             ORDER BY code ASC`,
            [pnNorm],
          )
        ).rows;
        if (exact.length > 0) {
          return { matchType: 'exact_pn', matches: exact.map(toSealKit) };
        }
      }

      const all = (
        await pool.query<SealKitRow>(
          `SELECT ${SELECT_COLS}
           FROM local_hpi.seal_kits
           ORDER BY (cylinder_pn_norm = '') ASC, cylinder_pn ASC, component_name ASC, code ASC`,
        )
      ).rows.map(toSealKit);

      if (q?.trim()) {
        const matches = filterSealCatalog(all, q.trim()).slice(0, 25);
        return { matchType: matches.length ? 'search' : 'none', matches };
      }

      const modelNorm = normalizeSealText(model);
      const brandNorm = normalizeSealText(brand);
      if (modelNorm || brandNorm) {
        const fallback = all.filter((row) => {
          const rm = normalizeSealText(row.data.model);
          const rb = normalizeSealText(row.data.brand);
          if (modelNorm && brandNorm) {
            return (rm.includes(modelNorm) || modelNorm.includes(rm)) && rm && rb.includes(brandNorm);
          }
          if (modelNorm) return Boolean(rm) && (rm.includes(modelNorm) || modelNorm.includes(rm));
          return Boolean(rb) && rb.includes(brandNorm);
        });
        if (fallback.length > 0) {
          return { matchType: 'fallback_model', matches: fallback.slice(0, 25) };
        }
      }

      return { matchType: 'none', matches: [] };
    },
  );

  app.put(
    '/api/local/seal-kits/:id',
    { schema: { params, body: SaveSealKitBodySchema } },
    async (req) => {
      const { id } = req.params as { id: string };
      const { expectedRevision, data: rawData } = req.body as {
        expectedRevision: number;
        data: SealKitData;
      };
      const data = sanitizeKitData(rawData);
      const signature = sealKitSignature(data);
      const cylinderPnNorm = normalizePartNumber(data.cylinderPn);
      const kitPnNorm = normalizePartNumber(data.kitPn);

      try {
        return await transaction(async (c) => {
          const old = (
            await c.query<{ revision: number }>(
              'SELECT revision FROM local_hpi.seal_kits WHERE id = $1 FOR UPDATE',
              [id],
            )
          ).rows[0];
          if (!old && expectedRevision !== 0) reject('El kit de sellos no existe', 404);
          if (old && old.revision !== expectedRevision) {
            reject('El kit de sellos cambió. Actualiza Maestros antes de guardar.', 409);
          }
          const saved = !old
            ? (
                await c.query<SealKitRow>(
                  `INSERT INTO local_hpi.seal_kits(
                    id, signature, cylinder_pn, cylinder_pn_norm, kit_pn, kit_pn_norm,
                    component_name, model, brand, items
                  ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb)
                  RETURNING ${SELECT_COLS}`,
                  [
                    id,
                    signature,
                    data.cylinderPn,
                    cylinderPnNorm,
                    data.kitPn,
                    kitPnNorm,
                    data.componentName,
                    data.model,
                    data.brand,
                    JSON.stringify(data.items),
                  ],
                )
              ).rows[0]
            : (
                await c.query<SealKitRow>(
                  `UPDATE local_hpi.seal_kits
                   SET signature=$2, cylinder_pn=$3, cylinder_pn_norm=$4, kit_pn=$5, kit_pn_norm=$6,
                       component_name=$7, model=$8, brand=$9, items=$10::jsonb,
                       revision=revision+1, updated_at=now()
                   WHERE id=$1
                   RETURNING ${SELECT_COLS}`,
                  [
                    id,
                    signature,
                    data.cylinderPn,
                    cylinderPnNorm,
                    data.kitPn,
                    kitPnNorm,
                    data.componentName,
                    data.model,
                    data.brand,
                    JSON.stringify(data.items),
                  ],
                )
              ).rows[0];
          return toSealKit(saved);
        });
      } catch (e: any) {
        if (e.code === '23505') {
          reject('Ya existe un kit de sellos con ese mismo P/N de cilindro o combinación.', 409);
        }
        throw e;
      }
    },
  );

  app.delete('/api/local/seal-kits/:id', { schema: { params } }, async (req) => {
    const { id } = req.params as { id: string };
    const res = await pool.query<{ id: string; code: string }>(
      'DELETE FROM local_hpi.seal_kits WHERE id = $1 RETURNING id, code',
      [id],
    );
    if (!res.rowCount) reject('Kit de sellos no encontrado', 404);
    return { ok: true, id: res.rows[0].id, code: res.rows[0].code };
  });

  app.post(
    '/api/local/seal-kits/import',
    { schema: { body: ImportSealKitsBodySchema } },
    async (req) => {
      const { kits } = req.body as { kits: SealKitData[] };
      return transaction(async (c) => {
        let created = 0;
        let updated = 0;
        for (const kit of kits) {
          const result = await upsertBySignature(c, kit);
          if (result.created) created++;
          else updated++;
        }
        const total = Number(
          (await c.query<{ n: string }>('SELECT count(*) AS n FROM local_hpi.seal_kits')).rows[0].n,
        );
        return { imported: kits.length, created, updated, total };
      });
    },
  );
}
