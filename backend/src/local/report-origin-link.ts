import { open } from 'node:fs/promises';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { PoolClient } from 'pg';
import { pool, transaction } from './store.js';
import { snapshotHash } from './domain.js';
import { persistSavedEvaluation } from './saved-evaluations.js';
import { httpError, UUID_REGEX as uuid } from './http-utils.js';
function fail(message: string, statusCode = 409): never {
  httpError(message, statusCode);
}
const sha = /^[a-f0-9]{64}$/u;
const hash = (b: Buffer) => createHash('sha256').update(b).digest('hex');
const only = (v: any, keys: string[]) =>
  v &&
  typeof v === 'object' &&
  !Array.isArray(v) &&
  Object.keys(v).length === keys.length &&
  keys.every((k) => Object.hasOwn(v, k));
type Derived = {
  sourceId: string;
  sourceSha256: string;
  photoSha256: string;
  page: number;
  manifestSha256: string;
  assetName: string;
};
async function derivedPhotos() {
  let handle;
  try {
    handle = await open(join(process.env.DATA_DIR || '/data', 'source-photo-proofs.json'), 'r');
    const parts: Buffer[] = [];
    let size = 0;
    for (;;) {
      const buffer = Buffer.alloc(Math.min(65536, 2_000_001 - size)),
        { bytesRead } = await handle.read(buffer, 0, buffer.length, null);
      if (!bytesRead) break;
      size += bytesRead;
      if (size > 2_000_000) throw Error();
      parts.push(buffer.subarray(0, bytesRead));
    }
    const raw = Buffer.concat(parts),
      value = JSON.parse(raw.toString('utf8'));
    if (
      !only(value, ['schemaVersion', 'entries']) ||
      value.schemaVersion !== 1 ||
      !Array.isArray(value.entries) ||
      value.entries.length > 5000 ||
      value.entries.some(
        (e: any) =>
          !only(e, [
            'sourceId',
            'sourceSha256',
            'photoSha256',
            'page',
            'manifestSha256',
            'assetName',
          ]) ||
          !uuid.test(e.sourceId) ||
          !sha.test(e.sourceSha256) ||
          !sha.test(e.photoSha256) ||
          !sha.test(e.manifestSha256) ||
          !Number.isInteger(e.page) ||
          e.page < 1 ||
          e.page > 100000 ||
          typeof e.assetName !== 'string' ||
          !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,120}\.(png|jpe?g)$/u.test(e.assetName),
      )
    )
      throw Error();
    return { sha256: hash(raw), entries: value.entries as Derived[] };
  } catch (error: any) {
    if (error.code === 'ENOENT') return { sha256: 'absent', entries: [] as Derived[] };
    return fail('Revisa el índice privado de procedencia fotográfica.', 422);
  } finally {
    await handle?.close();
  }
}
function reportPhotos(content: any) {
  const photos = [
    content.recepcionFoto,
    ...(content.componentesEvaluados || []).flatMap((p: any) => p.fotos || []),
    ...(content.galeriaFotos || []),
  ].filter(Boolean);
  if (photos.length > 200)
    fail('Esta revisión admite hasta 200 fotos. Revisa el origen con una selección acotada.', 422);
  const result = new Map<string, { id: string; sha256: string }>();
  for (const photo of photos) {
    if (
      typeof photo.sha256 === 'string' &&
      /^[a-f0-9]{64}$/.test(photo.sha256) &&
      photo.mimeType !== 'image/svg+xml'
    ) {
      const item = { id: String(photo.id), sha256: photo.sha256 };
      result.set(JSON.stringify(item), item);
      continue;
    }
    const match =
      typeof photo.dataUrl === 'string' &&
      photo.dataUrl.match(/^data:image\/(?:png|jpeg);base64,([a-zA-Z0-9+/=\r\n]+)$/u);
    if (!match) continue;
    const bytes = Buffer.from(match[1], 'base64');
    if (!bytes.length) continue;
    const item = { id: String(photo.id), sha256: hash(bytes) };
    result.set(JSON.stringify(item), item);
  }
  return [...result.values()];
}
export async function originLinkPreview(c: Pick<PoolClient, 'query'>, id: string, lock = false) {
  const row = (
    await c.query(
      'SELECT id,document_code,revision,sha256,editing_status,content FROM local_hpi.saved_evaluations WHERE id=$1' +
        (lock ? ' FOR UPDATE' : ''),
      [id],
    )
  ).rows[0];
  if (!row) fail('Informe no encontrado.', 404);
  const photos = reportPhotos(row.content),
    index = await derivedPhotos(),
    hashes = [...new Set(photos.map((p) => p.sha256))],
    derived = index.entries.filter((e) => hashes.includes(e.photoSha256));
  const direct = (
    await c.query(
      'SELECT id,source_id,sha256,page FROM local_hpi.evidence WHERE sha256=ANY($1::text[])',
      [hashes],
    )
  ).rows;
  const sourceIds = [
    ...new Set([
      ...derived.map((e) => e.sourceId),
      ...direct.map((e) => e.source_id),
      ...(uuid.test(row.content.sourceId || '') ? [row.content.sourceId] : []),
    ]),
  ];
  const sources = (
    await c.query(
      'SELECT id,sha256,filename FROM local_hpi.sources WHERE id=ANY($1::uuid[]) ORDER BY id' +
        (lock ? ' FOR SHARE' : ''),
      [sourceIds],
    )
  ).rows;
  const candidates = sources
    .map((source) => {
      const receipts = photos
        .flatMap((photo) => [
          ...direct
            .filter((e) => e.source_id === source.id && e.sha256 === photo.sha256)
            .map((e) => ({
              photoId: photo.id,
              photoSha256: photo.sha256,
              page: e.page,
              type: 'evidence',
              evidenceId: e.id,
            })),
          ...derived
            .filter(
              (e) =>
                e.sourceId === source.id &&
                e.sourceSha256 === source.sha256 &&
                e.photoSha256 === photo.sha256,
            )
            .map((e) => ({
              photoId: photo.id,
              photoSha256: photo.sha256,
              page: e.page,
              type: 'local_asset_manifest',
              manifestSha256: e.manifestSha256,
              assetName: e.assetName,
            })),
        ])
        .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b), 'en'));
      return {
        sourceId: source.id,
        filename: source.filename,
        sha256: source.sha256,
        distinctPhotos: new Set(receipts.map((r) => r.photoSha256)).size,
        photoCount: new Set(receipts.map((r) => r.photoId)).size,
        pages: [...new Set(receipts.map((r) => r.page))]
          .filter(Number.isInteger)
          .sort((a, b) => a - b),
        receipts,
      };
    })
    .filter((s) => s.distinctPhotos)
    .sort(
      (a, b) =>
        b.distinctPhotos - a.distinctPhotos ||
        a.filename.localeCompare(b.filename, 'en') ||
        a.sourceId.localeCompare(b.sourceId),
    );
  if (candidates.length > 50)
    fail(
      'Hay demasiados documentos con las mismas fotos. Revisa el origen antes de vincular.',
      422,
    );
  const current = sources.find((s) => s.id === row.content.sourceId),
    previewSha256 = snapshotHash({
      policy: 'exact-photo-origin-v1',
      reportId: id,
      revision: row.revision,
      reportSha256: row.sha256,
      indexSha256: index.sha256,
      candidates,
    });
  return {
    row,
    candidates,
    preview: {
      id,
      documentCode: row.document_code,
      revision: row.revision,
      editingStatus: row.editing_status,
      previewSha256,
      current: current
        ? { sourceId: current.id, filename: current.filename, sha256: current.sha256 }
        : null,
      unresolved: !!row.content.sourceId && !current,
      candidates: candidates.map(({ receipts, ...publicValue }) => publicValue),
    },
  };
}
export function registerOriginLinks(
  app: FastifyInstance,
  admin: (req: FastifyRequest, reply: FastifyReply) => Promise<unknown>,
) {
  const base = '/api/local/rag/admin/retrieval-reports/:id',
    params = {
      type: 'object',
      required: ['id'],
      additionalProperties: false,
      properties: {
        id: { type: 'string', minLength: 1, maxLength: 100, pattern: '^[a-zA-Z0-9_-]+$' },
      },
    };
  app.get(base + '/origin-preview', { preHandler: admin, schema: { params } }, async (req) => {
    const c = await pool.connect();
    try {
      await c.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
      const value = await originLinkPreview(c, (req.params as any).id);
      await c.query('COMMIT');
      return value.preview;
    } catch (error) {
      await c.query('ROLLBACK');
      throw error;
    } finally {
      c.release();
    }
  });
  app.post(
    base + '/origin-link',
    {
      preHandler: admin,
      preValidation: async (req) => {
        const b = req.body as any;
        if (!only(b, ['expectedRevision', 'sourceId', 'previewSha256']))
          fail('Envía versión, documento y comparación.', 400);
      },
      schema: {
        params,
        body: {
          type: 'object',
          required: ['expectedRevision', 'sourceId', 'previewSha256'],
          additionalProperties: false,
          properties: {
            expectedRevision: { type: 'integer', minimum: 1 },
            sourceId: { type: 'string', pattern: uuid.source },
            previewSha256: { type: 'string', pattern: sha.source },
          },
        },
      },
    },
    async (req) =>
      transaction(async (c) => {
        const id = (req.params as any).id,
          b = req.body as any;
        await c.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))', [
          'saved-evaluation:' + id,
        ]);
        const current = (
          await c.query(
            'SELECT content,revision,editing_status FROM local_hpi.saved_evaluations WHERE id=$1 FOR UPDATE',
            [id],
          )
        ).rows[0];
        if (!current) fail('Informe no encontrado.', 404);
        if (current.editing_status === 'finalizado')
          fail('Vuelve a editar el informe antes de cambiar su origen.', 423);
        const prior = current.content.originLink;
        if (
          prior?.previewSha256 === b.previewSha256 &&
          prior.baseRevision === b.expectedRevision &&
          current.revision === b.expectedRevision + 1 &&
          current.content.sourceId === b.sourceId
        )
          return persistSavedEvaluation(c, id, current.revision, current.content, true);
        if (current.revision !== b.expectedRevision)
          fail('El informe cambió. Abre de nuevo su origen.');
        if (current.content.sourceId) fail('El informe ya tiene un vínculo de origen.');
        const value = await originLinkPreview(c, id, true);
        if (value.preview.previewSha256 !== b.previewSha256)
          fail('La comparación cambió. Vuelve a revisar el origen.');
        const candidate = value.candidates.find((s) => s.sourceId === b.sourceId);
        if (!candidate) fail('El documento ya no coincide con las fotos de esta versión.');
        const content = {
          ...current.content,
          sourceId: candidate.sourceId,
          sourceDocument: {
            id: candidate.sourceId,
            sha256: candidate.sha256,
            filename: candidate.filename,
          },
          originLink: {
            policy: 'exact-photo-origin-v1',
            baseRevision: current.revision,
            baseSha256: value.row.sha256,
            previewSha256: b.previewSha256,
            sourceId: candidate.sourceId,
            sourceSha256: candidate.sha256,
            receipts: candidate.receipts,
            linkedAt: new Date().toISOString(),
          },
        };
        return persistSavedEvaluation(c, id, b.expectedRevision, content, true);
      }),
  );
}
