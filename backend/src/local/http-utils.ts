import { readFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';

export const UUID_PATTERN = '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
export const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/u;
export const TOKEN_PATTERN = '^[A-Za-z0-9_-]{43}$';

export const uuidIdParamsSchema = {
  type: 'object',
  required: ['id'],
  additionalProperties: false,
  properties: { id: { type: 'string', pattern: UUID_PATTERN } },
} as const;

export function httpError(message: string, statusCode = 400): never {
  throw Object.assign(new Error(message), { statusCode });
}

export function resolveDataRoot(): string {
  return resolve(process.env.DATA_DIR || '.local/data');
}

export async function readSafeDataFile(dataRoot: string, relativePath: string): Promise<Buffer> {
  const full = resolve(dataRoot, relativePath);
  if (!full.startsWith(dataRoot + sep)) {
    httpError('Ruta inválida', 400);
  }
  return readFile(full);
}
