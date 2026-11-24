const reportSuggestionsSchema = { type: 'array' } as const;
function validateRawReportSuggestions(content: any) {
  if (content?.appliedReportSuggestions && !Array.isArray(content.appliedReportSuggestions)) {
    throw Object.assign(new Error('Formato de sugerencias inválido'), { statusCode: 400 });
  }
}
import type { FastifyInstance } from 'fastify';
import type { PoolClient } from 'pg';
import { pool, transaction } from './store.js';
import {
  assemblyViewSchema,
  validateWorkAssessments,
  validateAssemblyReferences,
  validateRawAssemblyVectors,
} from './assembly-view.js';
import { snapshotHash } from './domain.js';

const keySchema = {
  type: 'object',
  required: ['key'],
  properties: { key: { type: 'string', minLength: 1, maxLength: 100 } },
};
const metadata =
  'id,document_code AS "documentCode",revision,sha256,saved_at AS "savedAt",editing_status AS "editingStatus"';
function reject(message: string, statusCode = 400): never {
  throw Object.assign(new Error(message), { statusCode });
}
function validate(content: any, key: string) {
  if (
    !content ||
    content.id !== key ||
    typeof content.ot !== 'string' ||
    typeof content.cliente !== 'string'
  )
    reject('Ficha inválida o identidad diferente');
  for (const field of ['componentesEvaluados', 'repuestos', 'trabajos', 'conclusiones'])
    if (!Array.isArray(content[field])) reject('Falta la lista ' + field);
  for (const field of ['trabajos', 'conclusiones'])
    if (content[field].some((v: any) => typeof v !== 'string')) reject('Texto inválido');
  const photo = (p: any) => {
    if (
      !p ||
      typeof p.id !== 'string' ||
      typeof p.nombre !== 'string' ||
      typeof p.dataUrl !== 'string' ||
      (!/^data:image\/(png|jpeg|svg\+xml);base64,[a-zA-Z0-9+/=\r\n]+$/.test(p.dataUrl) &&
        !/^data:image\/svg\+xml;charset=utf-8,/.test(p.dataUrl))
    )
      reject('Fotografía inválida');
  };
  if (content.recepcionFoto) photo(content.recepcionFoto);
  for (const c of content.componentesEvaluados) {
    if (
      !c ||
      typeof c.id !== 'string' ||
      typeof c.tipo !== 'string' ||
      !Array.isArray(c.fotos) ||
      typeof c.comentario !== 'string' ||
      typeof c.recomendacion !== 'string'
    )
      reject('Componente inválido');
    c.fotos.forEach(photo);
  }
  for (const p of [
    content.recepcionFoto,
    ...content.componentesEvaluados.flatMap((component: any) => component.fotos),
    ...(Array.isArray(content.galeriaFotos) ? content.galeriaFotos : []),
  ].filter(Boolean)) {
    if (p.rotation !== undefined && ![0, 90, 180, 270].includes(p.rotation))
      reject('Giro de fotografía inválido');
    for (const field of ['naturalWidth', 'naturalHeight'])
      if (
        p[field] !== undefined &&
        (!Number.isFinite(p[field]) || p[field] <= 0 || p[field] > 100000)
      )
        reject('Dimensiones de fotografía inválidas');
  }
  for (const p of [
    content.recepcionFoto,
    ...content.componentesEvaluados.flatMap((component: any) => component.fotos),
    ...(Array.isArray(content.galeriaFotos) ? content.galeriaFotos : []),
  ].filter(Boolean))
    if (p.orientationMode !== undefined && !['auto', 'manual'].includes(p.orientationMode))
      reject('Modo de orientación inválido');
  for (const component of content.componentesEvaluados)
    if (
      component.workAssessment !== undefined &&
      !['good', 'minor', 'work'].includes(component.workAssessment)
    )
      reject('Estado del semáforo inválido');
  for (const component of content.componentesEvaluados) {
    try {
      validateWorkAssessments(component);
    } catch (error) {
      reject((error as Error).message);
    }
  }
  if (
    content.workClassificationRunId !== undefined &&
    (typeof content.workClassificationRunId !== 'string' ||
      !/^[-a-f0-9]{36}$/.test(content.workClassificationRunId))
  )
    reject('Referencia de clasificación inválida');
  validateAssemblyReferences(content);
  const clean = { ...content };
  delete clean.savedRevision;
  delete clean.savedAt;
  delete clean.savedEditingStatus;
  delete clean.documentCode;
  delete clean.formatCode;
  delete clean.formatDate;
  delete clean.nombreOt;
  delete clean.workOrderNameGenerated;
  return clean;
}
export function registerSavedEvaluations(app: FastifyInstance) {
  app.get(
    '/api/local/saved-evaluations/:key/versions',
    { schema: { params: keySchema } },
    async (req) => {
      const key = (req.params as any).key,
        state = (
          await pool.query(
            'SELECT deleted_at AS "deletedAt" FROM local_hpi.saved_evaluations WHERE id=$1',
            [key],
          )
        ).rows[0];
      if (state?.deletedAt) reject('Informe guardado no encontrado', 404);
      return (
        await pool.query(
          `SELECT id,revision,sha256,saved_at AS "savedAt",editing_status AS "editingStatus" FROM local_hpi.saved_evaluation_versions WHERE id=$1 ORDER BY revision DESC`,
          [key],
        )
      ).rows;
    },
  );
  app.get(
    '/api/local/saved-evaluations',
    async () =>
      (
        await pool.query(
          `SELECT ${metadata},content->>'ot' AS ot,content->>'cliente' AS cliente,content->>'descripcion' AS descripcion FROM local_hpi.saved_evaluations WHERE deleted_at IS NULL ORDER BY saved_at DESC,id`,
        )
      ).rows,
  );
  app.get('/api/local/saved-evaluations/next-code', async () => {
    const res = await pool.query(
      `SELECT 'INF-' || lpad((CASE WHEN is_called THEN last_value + 1 ELSE last_value END)::text, GREATEST(6, length((CASE WHEN is_called THEN last_value + 1 ELSE last_value END)::text)), '0') AS "nextCode" FROM local_hpi.saved_evaluations_number_seq`,
    );
    return res.rows[0] || { nextCode: 'INF-000001' };
  });
  app.get('/api/local/saved-evaluations/:key', { schema: { params: keySchema } }, async (req) => {
    const row = (
      await pool.query(
        `SELECT ${metadata},content FROM local_hpi.saved_evaluations WHERE id=$1 AND deleted_at IS NULL`,
        [(req.params as any).key],
      )
    ).rows[0];
    if (!row) reject('Informe guardado no encontrado', 404);
    return row;
  });
  app.put(
    '/api/local/saved-evaluations/:key',
    {
      bodyLimit: 40 * 1024 * 1024,
      preValidation: async (req) => {
        validateRawAssemblyVectors((req.body as any)?.content);
        validateRawReportSuggestions((req.body as any)?.content);
      },
      schema: {
        params: keySchema,
        body: {
          type: 'object',
          additionalProperties: false,
          required: ['expectedRevision', 'content'],
          properties: {
            expectedRevision: { type: 'integer', minimum: 0 },
            content: {
              type: 'object',
              properties: {
                assemblyView: assemblyViewSchema,
                appliedReportSuggestions: reportSuggestionsSchema,
              },
            },
          },
        },
      },
    },
    async (req) => {
      const key = (req.params as any).key,
        b = req.body as { expectedRevision: number; content: any };
      return transaction((c) => persistSavedEvaluation(c, key, b.expectedRevision, b.content));
    },
  );
  app.delete(
    '/api/local/saved-evaluations/:key',
    {
      schema: {
        params: keySchema,
        body: {
          type: 'object',
          additionalProperties: false,
          required: ['expectedRevision'],
          properties: { expectedRevision: { type: 'integer', minimum: 1 } },
        },
      },
    },
    async (req) => {
      const key = (req.params as any).key,
        { expectedRevision } = req.body as { expectedRevision: number };
      return transaction(async (c) => {
        await c.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))', [
          'saved-evaluation:' + key,
        ]);
        const current = (
          await c.query(
            'SELECT id,document_code AS "documentCode",revision,deleted_at AS "deletedAt" FROM local_hpi.saved_evaluations WHERE id=$1 FOR UPDATE',
            [key],
          )
        ).rows[0];
        if (!current || current.deletedAt) reject('Informe guardado no encontrado', 404);
        if (current.revision !== expectedRevision)
          reject('Existe otra versión. Actualiza el listado antes de continuar.', 409);
        const row = (
          await c.query(
            'UPDATE local_hpi.saved_evaluations SET deleted_at=now() WHERE id=$1 AND deleted_at IS NULL RETURNING id,document_code AS "documentCode",revision,deleted_at AS "deletedAt"',
            [key],
          )
        ).rows[0];
        await c.query(
          'UPDATE local_hpi.client_deliveries SET revoked_at=coalesce(revoked_at,now()) WHERE report_id=$1 AND revoked_at IS NULL',
          [key],
        );
        return row;
      });
    },
  );
  for (const [action, status] of [
    ['finalize', 'finalizado'],
    ['reopen', 'borrador'],
  ] as const)
    app.post(
      '/api/local/saved-evaluations/:key/' + action,
      {
        schema: {
          params: keySchema,
          body: {
            type: 'object',
            additionalProperties: false,
            required: ['expectedRevision'],
            properties: { expectedRevision: { type: 'integer', minimum: 1 } },
          },
        },
      },
      async (req) => {
        const key = (req.params as any).key,
          { expectedRevision } = req.body as { expectedRevision: number };
        return transaction(async (c) => {
          await c.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))', [
            'saved-evaluation:' + key,
          ]);
          const current = (
            await c.query(
              `SELECT ${metadata},content FROM local_hpi.saved_evaluations WHERE id=$1 AND deleted_at IS NULL FOR UPDATE`,
              [key],
            )
          ).rows[0];
          if (!current) reject('Informe guardado no encontrado', 404);
          if (current.editingStatus === status) {
            const { content, ...receipt } = current;
            return receipt;
          }
          if (current.revision !== expectedRevision)
            reject('Existe otra versión. Actualiza el listado antes de continuar.', 409);
          const row = (
            await c.query(
              `UPDATE local_hpi.saved_evaluations SET editing_status=$2,revision=revision+1,saved_at=now() WHERE id=$1 RETURNING ${metadata}`,
              [key, status],
            )
          ).rows[0];
          await c.query(
            'INSERT INTO local_hpi.saved_evaluation_versions(id,revision,content,sha256,saved_at,editing_status) VALUES($1,$2,$3,$4,$5,$6)',
            [key, row.revision, current.content, current.sha256, row.savedAt, status],
          );
          return row;
        });
      },
    );
}

// Shared persistence contract; only the protected origin operation may introduce its receipt.
export async function persistSavedEvaluation(
  c: PoolClient,
  key: string,
  expectedRevision: number,
  raw: any,
  allowOriginLink = false,
) {
  const content = validate(raw, key),
    sha256 = snapshotHash(content);
  await c.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))', [
    'saved-evaluation:' + key,
  ]);
  const current = (
    await c.query(
      `SELECT ${metadata},deleted_at AS "deletedAt",content->'originLink' AS origin_link,content->>'sourceId' AS source_id,content->'sourceDocument' AS source_document FROM local_hpi.saved_evaluations WHERE id=$1 FOR UPDATE`,
      [key],
    )
  ).rows[0];
  if (current?.deletedAt) reject('El informe fue eliminado y ya no está disponible.', 404);
  if (current?.editingStatus === 'finalizado')
    reject('El informe está finalizado. Usa Volver a editar antes de modificarlo.', 423);
  if (
    !allowOriginLink &&
    (snapshotHash(content.originLink ?? null) !== snapshotHash(current?.origin_link ?? null) ||
      (current?.origin_link &&
        (content.sourceId !== current.source_id ||
          snapshotHash(content.sourceDocument ?? null) !==
            snapshotHash(current.source_document ?? null))))
  )
    reject('El vínculo de origen sólo se modifica desde su revisión.', 409);
  if (current?.sha256 === sha256) {
    const { origin_link, source_id, source_document, deletedAt, ...receipt } = current;
    return receipt;
  }
  if ((current?.revision || 0) !== expectedRevision)
    reject('Existe una versión más reciente. Abre el informe guardado antes de reemplazarlo.', 409);
  const revision = (current?.revision || 0) + 1;
  const row = current
    ? (
        await c.query(
          `UPDATE local_hpi.saved_evaluations SET revision=$2,content=$3,sha256=$4,saved_at=now() WHERE id=$1 RETURNING ${metadata}`,
          [key, revision, content, sha256],
        )
      ).rows[0]
    : (
        await c.query(
          `INSERT INTO local_hpi.saved_evaluations(id,revision,content,sha256) VALUES($1,$2,$3,$4) RETURNING ${metadata}`,
          [key, revision, content, sha256],
        )
      ).rows[0];
  await c.query(
    'INSERT INTO local_hpi.saved_evaluation_versions(id,revision,content,sha256,saved_at) VALUES($1,$2,$3,$4,$5)',
    [key, revision, content, sha256, row.savedAt],
  );
  return row;
}
