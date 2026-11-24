import { randomBytes } from 'node:crypto';
import { SignJWT, jwtVerify, type JWTPayload } from 'jose';
export type WorkerRole = 'admin' | 'worker';
export type WorkerJwtConfig = {
  username: string;
  role: WorkerRole;
  jwtKey: string;
  publicBaseUrl: string;
};
export const workerJwtVersion = 1;
export const workerJwtLifetime = 43200;
function key(config: WorkerJwtConfig) {
  if (!/^[a-f0-9]{64}$/.test(config.jwtKey)) throw new Error('Clave JWT inválida');
  return Buffer.from(config.jwtKey, 'hex');
}
export async function issueWorkerJwt(config: WorkerJwtConfig) {
  const now = Math.floor(Date.now() / 1000);
  return new SignJWT({ role: config.role })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setIssuer(config.publicBaseUrl)
    .setAudience('hpi-worker')
    .setSubject(config.username)
    .setIssuedAt(now)
    .setExpirationTime(now + workerJwtLifetime)
    .setJti(randomBytes(32).toString('base64url'))
    .sign(key(config));
}
export async function verifyWorkerJwt(
  token: string,
  config: WorkerJwtConfig,
): Promise<JWTPayload | null> {
  if (!token || token.length > 4096) return null;
  try {
    const { payload } = await jwtVerify(token, key(config), {
      algorithms: ['HS256'],
      typ: 'JWT',
      issuer: config.publicBaseUrl,
      audience: 'hpi-worker',
      requiredClaims: ['sub', 'role', 'iat', 'exp', 'jti'],
      maxTokenAge: '12h',
      clockTolerance: 0,
    });
    if (
      payload.sub !== config.username ||
      payload.role !== config.role ||
      typeof payload.jti !== 'string' ||
      !/^[A-Za-z0-9_-]{43}$/.test(payload.jti) ||
      typeof payload.iat !== 'number' ||
      typeof payload.exp !== 'number' ||
      payload.exp <= payload.iat ||
      payload.exp - payload.iat > workerJwtLifetime
    )
      return null;
    return payload;
  } catch {
    return null;
  }
}
