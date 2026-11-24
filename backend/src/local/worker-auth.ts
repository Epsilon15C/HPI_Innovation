import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { randomBytes, createHash, scrypt, timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import {
  issueWorkerJwt,
  verifyWorkerJwt,
  workerJwtLifetime,
  type WorkerRole,
  type WorkerJwtConfig,
} from './worker-jwt.js';
import { pool } from './store.js';
export type WorkerAuth = {
  username: string;
  salt: string;
  hash: string;
  publicBaseUrl: string;
  jwtKey?: string;
  role?: WorkerRole;
};
export const tokenHash = (token: string) => createHash('sha256').update(token).digest('hex');
export const rejectAccess = (message = 'Acceso no disponible', statusCode = 401): never => {
  throw Object.assign(new Error(message), { statusCode });
};
export const passwordHash = (password: string, salt: string) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(password, salt, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (error, key) =>
      error ? reject(error) : resolve(key),
    ),
  );
async function readAccess(path: string) {
  const raw = await readFile(path, 'utf8');
  try {
    return JSON.parse(raw);
  } catch {
    throw new Error('Configuración de acceso inválida');
  }
}
export async function loadWorkerAuth(path: string, publicBaseUrl: string): Promise<WorkerAuth> {
  let value: any,
    staged = false;
  try {
    value = await readAccess(join(dirname(path), 'worker-jwt.json'));
    staged = true;
  } catch (error: any) {
    if (error.code !== 'ENOENT') throw error;
    value = await readAccess(path);
  }
  const url = new URL(publicBaseUrl);
  if (
    (staged && value.schemaVersion !== 1) ||
    typeof value.username !== 'string' ||
    !/^[a-zA-Z0-9_.@-]{3,80}$/.test(value.username) ||
    typeof value.salt !== 'string' ||
    !/^[a-f0-9]{64}$/.test(value.salt) ||
    typeof value.hash !== 'string' ||
    !/^[a-f0-9]{128}$/.test(value.hash) ||
    typeof value.jwtKey !== 'string' ||
    !/^[a-f0-9]{64}$/.test(value.jwtKey) ||
    (value.role !== undefined && !['admin', 'worker'].includes(value.role)) ||
    url.username ||
    url.password ||
    (url.protocol !== 'https:' &&
      !(url.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)))
  )
    throw new Error('Configura acceso privado, clave JWT y URL HTTPS o loopback');
  return { ...value, role: value.role || 'worker', publicBaseUrl: url.origin };
}

export function readToken(req: FastifyRequest, name: string) {
  const value =
    req.headers.cookie
      ?.split(';')
      .map((v) => v.trim())
      .find((v) => v.startsWith(name + '='))
      ?.slice(name.length + 1) || '';
  return /^[A-Za-z0-9_-]{43}$/.test(value) ? value : '';
}
export function sessionCookie(
  reply: FastifyReply,
  name: string,
  token: string,
  seconds: number,
  secure: boolean,
  path = '/',
) {
  reply.header(
    'Set-Cookie',
    `${name}=${token}; Path=${path}; HttpOnly; SameSite=Strict; Max-Age=${Math.max(0, Math.floor(seconds))}${secure ? '; Secure' : ''}`,
  );
}
function readWorkerToken(req: FastifyRequest) {
  const value =
    req.headers.cookie
      ?.split(';')
      .map((v) => v.trim())
      .find((v) => v.startsWith('hpi_worker='))
      ?.slice('hpi_worker='.length) || '';
  return value.length <= 4096 && /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(value)
    ? value
    : '';
}
export async function workerSession(req: FastifyRequest, config: WorkerJwtConfig) {
  const token = readWorkerToken(req),
    claims = await verifyWorkerJwt(token, config);
  if (!claims) return null;
  return (
    (
      await pool.query(
        "SELECT username FROM local_hpi.access_sessions WHERE token_hash=$1 AND role='worker' AND username=$2 AND expires_at>now()",
        [tokenHash(token), claims.sub],
      )
    ).rows[0] || null
  );
}

export function registerWorkerAuth(app: FastifyInstance, config: WorkerAuth) {
  const runtime: WorkerJwtConfig = {
    ...config,
    role: config.role || 'worker',
    jwtKey: config.jwtKey || randomBytes(32).toString('hex'),
  };
  const secure = new URL(config.publicBaseUrl).protocol === 'https:',
    attempts = new Map<string, { count: number; until: number }>();
  app.addHook('preHandler', async (req, reply) => {
    reply
      .header('Cache-Control', 'no-store')
      .header('X-Content-Type-Options', 'nosniff')
      .header('Referrer-Policy', 'no-referrer');
    if (
      !['GET', 'HEAD', 'OPTIONS'].includes(req.method) &&
      req.headers.origin &&
      req.headers.origin !== new URL(config.publicBaseUrl).origin
    )
      rejectAccess('Origen no permitido', 403);
    const path = req.routeOptions.url || req.url.split('?')[0];
    if (path.startsWith('/api/local/') && path !== '/api/local/health') {
      const session = await workerSession(req, runtime);
      if (!session) rejectAccess('Inicia sesión como trabajador');
      (req as any).workerName = session.username;
      (req as any).workerRole = runtime.role;
    }
  });
  app.get('/api/auth/check', async (req) => {
    const session = await workerSession(req, runtime);
    if (!session) rejectAccess('Inicia sesión como trabajador');
    return { role: runtime.role, username: session.username };
  });
  app.post(
    '/api/auth/login',
    {
      schema: {
        body: {
          type: 'object',
          additionalProperties: false,
          required: ['username', 'password'],
          properties: {
            username: { type: 'string', maxLength: 80 },
            password: { type: 'string', minLength: 1, maxLength: 200 },
          },
        },
      },
    },
    async (req, reply) => {
      const key = req.ip,
        now = Date.now();
      for (const [id, state] of attempts) if (state.until < now) attempts.delete(id);
      if (attempts.size > 10000) rejectAccess('Intenta más tarde', 429);
      const state = attempts.get(key) || { count: 0, until: now + 300_000 };
      if (state.count >= 5) rejectAccess('Demasiados intentos. Espera cinco minutos.', 429);
      state.count++;
      attempts.set(key, state);
      const b = req.body as { username: string; password: string },
        hash = await passwordHash(b.password, config.salt);
      if (b.username !== config.username || !timingSafeEqual(hash, Buffer.from(config.hash, 'hex')))
        rejectAccess('Usuario o contraseña incorrectos');
      attempts.delete(key);
      const token = await issueWorkerJwt(runtime);
      await pool.query(
        "INSERT INTO local_hpi.access_sessions(token_hash,role,username,expires_at) VALUES($1,'worker',$2,now()+interval '12 hours')",
        [tokenHash(token), config.username],
      );
      sessionCookie(reply, 'hpi_worker', token, workerJwtLifetime, secure);
      return { role: runtime.role };
    },
  );
  app.post('/api/auth/logout', async (req, reply) => {
    const token = readWorkerToken(req);
    if (token)
      await pool.query(
        "DELETE FROM local_hpi.access_sessions WHERE token_hash=$1 AND role='worker'",
        [tokenHash(token)],
      );
    sessionCookie(reply, 'hpi_worker', '', 0, secure);
    return { ok: true };
  });
}
