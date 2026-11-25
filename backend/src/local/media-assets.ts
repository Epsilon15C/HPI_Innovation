import type { FastifyInstance, FastifyReply } from 'fastify';
import type { PoolClient } from 'pg';
import { createHash } from 'node:crypto';
import { pool } from './store.js';
import { httpError, UUID_REGEX } from './http-utils.js';

export type MediaKind = 'photo' | 'cad_glb';
export type MediaMimeType = 'image/jpeg' | 'image/png' | 'image/svg+xml' | 'model/gltf-binary';

export interface StoredMediaAsset {
  assetId: string;
  sha256: string;
  kind: MediaKind;
  mimeType: MediaMimeType;
  filename: string;
  size: number;
  url: string;
  createdAt?: string;
}

export const MAX_PHOTO_BYTES = 15 * 1024 * 1024;
export const MAX_GLB_BYTES = 35 * 1024 * 1024;

export const LOCAL_MEDIA_URL_REGEX =
  /^\/api\/local\/media\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/;
const ANY_MEDIA_URL_REGEX =
  /\/media\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/;
const PHOTO_DATA_URL_REGEX = /^data:image\/(png|jpeg|svg\+xml);base64,([a-zA-Z0-9+/=\r\n]+)$/;
const SVG_UTF8_DATA_URL_REGEX = /^data:image\/svg\+xml;charset=utf-8,(.+)$/s;
const GLB_DATA_URL_REGEX =
  /^data:(?:model\/gltf-binary|application\/octet-stream);base64,([a-zA-Z0-9+/=\r\n]+)$/;

function sanitizeFilename(name: string, fallback: string): string {
  const cleaned = (name || fallback)
    .replace(/[\r\n\0"/\\]/g, '_')
    .trim()
    .slice(0, 255);
  return cleaned || fallback;
}

export function detectMediaType(
  bytes: Buffer,
  declaredKind?: MediaKind,
): { kind: MediaKind; mimeType: MediaMimeType } {
  if (!bytes.length) httpError('Archivo vacío o inválido', 400);

  let detected: { kind: MediaKind; mimeType: MediaMimeType } | null = null;

  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    detected = { kind: 'photo', mimeType: 'image/png' };
  } else if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    detected = { kind: 'photo', mimeType: 'image/jpeg' };
  } else if (bytes.length >= 12 && bytes.subarray(0, 4).toString('ascii') === 'glTF') {
    detected = { kind: 'cad_glb', mimeType: 'model/gltf-binary' };
  } else if (declaredKind !== 'cad_glb') {
    const head = bytes.subarray(0, 512).toString('utf8').trimStart();
    if (head.startsWith('<svg') || (head.startsWith('<?xml') && head.includes('<svg'))) {
      detected = { kind: 'photo', mimeType: 'image/svg+xml' };
    }
  }

  if (!detected) {
    httpError('El archivo no coincide con un formato permitido (JPG, PNG, SVG o GLB)', 400);
  }
  if (declaredKind && detected.kind !== declaredKind) {
    httpError('El contenido del archivo no corresponde al tipo declarado', 400);
  }
  const limit = detected.kind === 'cad_glb' ? MAX_GLB_BYTES : MAX_PHOTO_BYTES;
  if (bytes.length > limit) {
    httpError(
      detected.kind === 'cad_glb'
        ? 'El modelo .glb excede el máximo de 35 MiB'
        : 'La fotografía excede el máximo de 15 MiB',
      400,
    );
  }
  return detected;
}

export async function storeMediaAsset(
  db: Pick<PoolClient, 'query'>,
  input: {
    bytes: Buffer;
    filename: string;
    declaredKind?: MediaKind;
    fallbackPhotoMime?: 'image/png' | 'image/jpeg' | 'image/svg+xml';
  },
): Promise<{ asset: StoredMediaAsset; created: boolean }> {
  let detected: { kind: MediaKind; mimeType: MediaMimeType };
  if (input.fallbackPhotoMime && input.declaredKind === 'photo') {
    if (!input.bytes.length || input.bytes.length > MAX_PHOTO_BYTES) {
      httpError('Fotografía inválida o mayor de 15 MiB', 400);
    }
    try {
      detected = detectMediaType(input.bytes, 'photo');
    } catch {
      detected = { kind: 'photo', mimeType: input.fallbackPhotoMime };
    }
  } else {
    detected = detectMediaType(input.bytes, input.declaredKind);
  }
  const sha256 = createHash('sha256').update(input.bytes).digest('hex');
  const filename = sanitizeFilename(
    input.filename,
    detected.kind === 'cad_glb' ? 'modelo.glb' : 'foto.png',
  );

  const inserted = await db.query<{
    assetId: string;
    sha256: string;
    kind: MediaKind;
    mimeType: MediaMimeType;
    filename: string;
    size: number;
    createdAt: string;
  }>(
    `INSERT INTO local_hpi.media_assets(sha256, kind, mime_type, filename, size, bytes)
     VALUES($1, $2, $3, $4, $5, $6)
     ON CONFLICT (sha256) DO NOTHING
     RETURNING id AS "assetId", sha256, kind, mime_type AS "mimeType", filename, size, created_at AS "createdAt"`,
    [sha256, detected.kind, detected.mimeType, filename, input.bytes.length, input.bytes],
  );

  if (inserted.rows[0]) {
    const row = inserted.rows[0];
    return {
      created: true,
      asset: { ...row, url: `/api/local/media/${row.assetId}` },
    };
  }

  const existing = (
    await db.query<{
      assetId: string;
      sha256: string;
      kind: MediaKind;
      mimeType: MediaMimeType;
      filename: string;
      size: number;
      createdAt: string;
    }>(
      `SELECT id AS "assetId", sha256, kind, mime_type AS "mimeType", filename, size, created_at AS "createdAt"
       FROM local_hpi.media_assets WHERE sha256=$1`,
      [sha256],
    )
  ).rows[0];

  if (!existing) httpError('No se pudo registrar el activo binario', 500);
  if (input.declaredKind && existing.kind !== input.declaredKind) {
    httpError('El activo existente no corresponde al tipo declarado', 400);
  }
  return {
    created: false,
    asset: { ...existing, url: `/api/local/media/${existing.assetId}` },
  };
}

export function extractAssetIdFromRef(item: any): string | null {
  if (!item || typeof item !== 'object') return null;
  if (typeof item.assetId === 'string' && UUID_REGEX.test(item.assetId)) {
    return item.assetId;
  }
  const candidate = typeof item.fileUrl === 'string' ? item.fileUrl : item.dataUrl;
  if (typeof candidate === 'string') {
    const match = candidate.match(LOCAL_MEDIA_URL_REGEX) || candidate.match(ANY_MEDIA_URL_REGEX);
    if (match) return match[1];
  }
  return null;
}

export function isValidPhotoRefOrDataUrl(p: any): boolean {
  if (!p || typeof p !== 'object' || typeof p.id !== 'string' || typeof p.nombre !== 'string') {
    return false;
  }
  const refId = extractAssetIdFromRef(p);
  if (refId) {
    if (p.dataUrl !== undefined && typeof p.dataUrl !== 'string') return false;
    if (
      typeof p.dataUrl === 'string' &&
      !LOCAL_MEDIA_URL_REGEX.test(p.dataUrl) &&
      !PHOTO_DATA_URL_REGEX.test(p.dataUrl) &&
      !SVG_UTF8_DATA_URL_REGEX.test(p.dataUrl)
    )
      return false;
    return true;
  }
  if (typeof p.dataUrl !== 'string') return false;
  return PHOTO_DATA_URL_REGEX.test(p.dataUrl) || SVG_UTF8_DATA_URL_REGEX.test(p.dataUrl);
}

export async function externalizeEvaluationMedia(
  db: Pick<PoolClient, 'query'>,
  content: any,
): Promise<any> {
  const lookupCache = new Map<string, StoredMediaAsset>();

  async function resolveExistingAsset(assetId: string, expectedKind: MediaKind) {
    let cached = lookupCache.get(assetId);
    if (!cached) {
      const row = (
        await db.query<{
          assetId: string;
          sha256: string;
          kind: MediaKind;
          mimeType: MediaMimeType;
          filename: string;
          size: number;
        }>(
          `SELECT id AS "assetId", sha256, kind, mime_type AS "mimeType", filename, size
           FROM local_hpi.media_assets WHERE id=$1`,
          [assetId],
        )
      ).rows[0];
      if (!row) httpError('Activo binario no encontrado en el almacenamiento local', 400);
      cached = { ...row, url: `/api/local/media/${row.assetId}` };
      lookupCache.set(assetId, cached);
    }
    if (cached.kind !== expectedKind) {
      httpError('Tipo de activo binario incompatible con el campo del informe', 400);
    }
    return cached;
  }

  async function normalizePhoto(p: any): Promise<any> {
    if (!p) return p;
    const refId = extractAssetIdFromRef(p);
    if (refId) {
      const asset = await resolveExistingAsset(refId, 'photo');
      return {
        ...p,
        assetId: asset.assetId,
        sha256: asset.sha256,
        mimeType: asset.mimeType,
        size: asset.size,
        dataUrl: asset.url,
      };
    }

    if (typeof p.dataUrl !== 'string') httpError('Fotografía inválida', 400);
    let bytes: Buffer;
    let fallbackPhotoMime: 'image/png' | 'image/jpeg' | 'image/svg+xml' = 'image/png';
    const b64 = p.dataUrl.match(PHOTO_DATA_URL_REGEX);
    if (b64) {
      fallbackPhotoMime = `image/${b64[1]}` as 'image/png' | 'image/jpeg' | 'image/svg+xml';
      bytes = Buffer.from(b64[2].replace(/\s+/g, ''), 'base64');
    } else {
      const svgUtf8 = p.dataUrl.match(SVG_UTF8_DATA_URL_REGEX);
      if (svgUtf8) {
        fallbackPhotoMime = 'image/svg+xml';
        bytes = Buffer.from(decodeURIComponent(svgUtf8[1]), 'utf8');
      } else {
        httpError('Fotografía inválida', 400);
      }
    }

    const { asset } = await storeMediaAsset(db, {
      bytes,
      filename: p.nombre || 'foto.png',
      declaredKind: 'photo',
      fallbackPhotoMime,
    });
    lookupCache.set(asset.assetId, asset);
    return {
      ...p,
      assetId: asset.assetId,
      sha256: asset.sha256,
      mimeType: asset.mimeType,
      size: asset.size,
      dataUrl: asset.url,
    };
  }

  async function normalizeCadModel(cad: any): Promise<any> {
    if (!cad) return cad;
    const refId = extractAssetIdFromRef(cad);
    if (refId) {
      const asset = await resolveExistingAsset(refId, 'cad_glb');
      const next = {
        ...cad,
        assetId: asset.assetId,
        sha256: asset.sha256,
        mimeType: asset.mimeType,
        size: asset.size,
        fileUrl: asset.url,
      };
      delete next.dataUrl;
      return next;
    }

    if (typeof cad.dataUrl === 'string') {
      const match = cad.dataUrl.match(GLB_DATA_URL_REGEX);
      if (!match) httpError('Modelo CAD inválido (se requiere archivo .glb)', 400);
      const bytes = Buffer.from(match[1].replace(/\s+/g, ''), 'base64');
      const { asset } = await storeMediaAsset(db, {
        bytes,
        filename: cad.filename || 'modelo.glb',
        declaredKind: 'cad_glb',
      });
      lookupCache.set(asset.assetId, asset);
      const next = {
        ...cad,
        assetId: asset.assetId,
        sha256: asset.sha256,
        mimeType: asset.mimeType,
        size: asset.size,
        fileUrl: asset.url,
      };
      delete next.dataUrl;
      return next;
    }

    httpError('Modelo CAD inválido (falta referencia de archivo .glb)', 400);
  }

  const out = { ...content };

  if (out.recepcionFoto) {
    out.recepcionFoto = await normalizePhoto(out.recepcionFoto);
  }

  if (Array.isArray(out.componentesEvaluados)) {
    const nextComps = [];
    for (const comp of out.componentesEvaluados) {
      const nextFotos = [];
      for (const f of comp.fotos || []) {
        nextFotos.push(await normalizePhoto(f));
      }
      nextComps.push({ ...comp, fotos: nextFotos });
    }
    out.componentesEvaluados = nextComps;
  }

  if (Array.isArray(out.galeriaFotos)) {
    const nextGaleria = [];
    for (const f of out.galeriaFotos) {
      nextGaleria.push(await normalizePhoto(f));
    }
    out.galeriaFotos = nextGaleria;
  }

  if (out.cadModel) {
    out.cadModel = await normalizeCadModel(out.cadModel);
  }

  return out;
}

export function extractProjectionMediaIds(projection: any): Set<string> {
  const ids = new Set<string>();
  const add = (item: any) => {
    const id = extractAssetIdFromRef(item);
    if (id) ids.add(id);
  };
  if (projection?.recepcionFoto) add(projection.recepcionFoto);
  for (const comp of projection?.componentesEvaluados || []) {
    for (const f of comp?.fotos || []) add(f);
  }
  if (projection?.cadModel) add(projection.cadModel);
  return ids;
}

export function rewriteProjectionMediaUrls(projection: any, base: string): any {
  if (!projection || typeof projection !== 'object') return projection;
  const rewritePhoto = (p: any) => {
    if (!p) return p;
    const id = extractAssetIdFromRef(p);
    return id ? { ...p, assetId: id, dataUrl: `${base}/media/${id}` } : p;
  };
  const out = { ...projection };
  if (out.recepcionFoto) out.recepcionFoto = rewritePhoto(out.recepcionFoto);
  if (Array.isArray(out.componentesEvaluados)) {
    out.componentesEvaluados = out.componentesEvaluados.map((c: any) => ({
      ...c,
      fotos: Array.isArray(c.fotos) ? c.fotos.map(rewritePhoto) : [],
    }));
  }
  if (out.cadModel) {
    const cadId = extractAssetIdFromRef(out.cadModel);
    if (cadId) {
      const nextCad = { ...out.cadModel, assetId: cadId, fileUrl: `${base}/media/${cadId}` };
      delete nextCad.dataUrl;
      out.cadModel = nextCad;
    }
  }
  return out;
}

export async function sendMediaAsset(
  assetId: string,
  reply: FastifyReply,
  allowedIds?: Set<string>,
) {
  if (!UUID_REGEX.test(assetId || '')) {
    httpError('Recurso no disponible', 404);
  }
  if (allowedIds && !allowedIds.has(assetId)) {
    httpError('Recurso no disponible', 404);
  }
  const row = (
    await pool.query<{
      id: string;
      sha256: string;
      mime_type: MediaMimeType;
      filename: string;
      bytes: Buffer;
    }>('SELECT id, sha256, mime_type, filename, bytes FROM local_hpi.media_assets WHERE id=$1', [
      assetId,
    ])
  ).rows[0];
  if (!row) httpError('Recurso no disponible', 404);

  const safeFilename = row.filename.replace(/["\r\n]/g, '_');
  return reply
    .header('Cache-Control', 'private, max-age=31536000, immutable')
    .header('X-Content-Type-Options', 'nosniff')
    .header('ETag', `"${row.sha256}"`)
    .header('Content-Disposition', `inline; filename="${safeFilename}"`)
    .type(row.mime_type)
    .send(row.bytes);
}

export function registerMediaAssets(app: FastifyInstance) {
  app.post('/api/local/media', async (req, reply) => {
    const part = await req.file();
    if (!part) httpError('Adjunta un archivo en el campo file', 400);

    const fields = part.fields as Record<string, any> | undefined;
    const rawKind = fields?.kind?.value;
    let declaredKind: MediaKind | undefined;
    if (rawKind !== undefined && rawKind !== '') {
      if (rawKind !== 'photo' && rawKind !== 'cad_glb') {
        httpError('Tipo de activo inválido (usar photo o cad_glb)', 400);
      }
      declaredKind = rawKind;
    }

    const bytes = await part.toBuffer();
    const { asset, created } = await storeMediaAsset(pool, {
      bytes,
      filename: part.filename || (declaredKind === 'cad_glb' ? 'modelo.glb' : 'foto.png'),
      declaredKind,
    });
    return reply.code(created ? 201 : 200).send(asset);
  });

  app.get('/api/local/media/:id', async (req, reply) => {
    return sendMediaAsset((req.params as any).id, reply);
  });
}
