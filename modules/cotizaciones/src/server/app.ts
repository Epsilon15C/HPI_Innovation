import Fastify from "fastify";
import cookie from "@fastify/cookie";
import multipart from "@fastify/multipart";
import staticPlugin from "@fastify/static";
import { Pool } from "pg";
import { randomBytes, randomUUID, createHash } from "node:crypto";
import { resolve } from "node:path";
import { z } from "zod";
import { hashPassword, verifyPassword, canWrite, canManage } from "./auth.js";
import { migrate, readState, execute, digest, tick } from "./db.js";
import { validateExtraction } from "../shared/domain.js";
import { demoState } from "../shared/demo.js";
import { migrateIntake } from "./intake.js";
import { registerIntakeRoutes } from "./intake-routes.js";
export type User = {
  id: string;
  username: string;
  name: string;
  role: "admin" | "sales" | "viewer";
  must_change: boolean;
};
const fail = (msg: string, statusCode = 422) =>
  Object.assign(new Error(msg), { statusCode });
const username = z
  .string()
  .trim()
  .min(3)
  .max(60)
  .regex(/^[a-z0-9._-]+$/);
const sha = (s: string) => createHash("sha256").update(s).digest("hex");
export async function buildApp(
  pool: Pool,
  options: { bootstrapPassword?: string; staticDir?: string } = {},
) {
  await migrate(pool);
  await migrateIntake(pool);
  if (options.bootstrapPassword)
    await pool.query(
      "INSERT INTO users(id,username,name,role,password_hash) SELECT $1,'bryan','Bryan','admin',$2 WHERE NOT EXISTS(SELECT 1 FROM users)",
      [randomUUID(), hashPassword(options.bootstrapPassword)],
    );
  const app = Fastify({
    logger: false,
    bodyLimit: 1024 * 1024,
    trustProxy: false,
  });
  await app.register(cookie);
  await app.register(multipart, {
    limits: { fileSize: 10 * 1024 * 1024, files: 1, fields: 0 },
  });
  app.decorateRequest("user", null);
  const attempts = new Map<string, { count: number; until: number }>();
  app.addHook("onRequest", async (req, reply) => {
    reply
      .header("Cache-Control", "no-store")
      .header("X-Content-Type-Options", "nosniff")
      .header("X-Frame-Options", "DENY")
      .header("Referrer-Policy", "no-referrer")
      .header(
        "Content-Security-Policy",
        "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; connect-src 'self'; frame-src 'self' blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
      );
    if (!req.url.startsWith("/api/") || req.url === "/api/health") return;
    if (
      !["GET", "HEAD"].includes(req.method) &&
      req.headers.origin &&
      req.headers.origin !== `http://${req.headers.host}` &&
      req.headers.origin !== `https://${req.headers.host}`
    )
      throw fail("Origen no permitido", 403);
    if (req.url === "/api/login") return;
    const token = req.cookies.hpi_quotes;
    if (!token) throw fail("Inicia sesión para continuar", 401);
    const user = (
      await pool.query(
        "SELECT u.id,u.username,u.name,u.role,u.must_change FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=$1 AND s.expires_at>now() AND u.active=true",
        [sha(token)],
      )
    ).rows[0];
    if (!user) throw fail("La sesión venció. Inicia sesión.", 401);
    (req as any).user = user;
    if (
      user.must_change &&
      !["/api/me", "/api/password", "/api/logout"].includes(req.url)
    )
      throw fail("Debes cambiar la contraseña inicial", 428);
  });
  app.setErrorHandler((error: any, _req, reply) => {
    const code = error.statusCode ?? (error instanceof z.ZodError ? 422 : 422);
    reply.code(code).send({
      error:
        error instanceof z.ZodError
          ? error.issues
              .map((i) => `${i.path.join(".")}: ${i.message}`)
              .join("; ")
          : code >= 500
            ? "No se pudo completar la operación"
            : error.message,
    });
  });
  const user = (req: any) => req.user as User;
  const write = (req: any) => {
    if (!canWrite(user(req).role))
      throw fail("Tu cuenta tiene acceso de lectura", 403);
  };
  const admin = (req: any) => {
    if (!canManage(user(req).role))
      throw fail("Se requiere administrador", 403);
  };
  const space = (req: any) => z.enum(["work", "demo"]).parse(req.params.space);
  registerIntakeRoutes(app, pool, {
    space,
    write,
    actor: (req) => user(req).username,
  });
  app.get("/api/health", async () => {
    await pool.query("SELECT 1");
    return { ok: true, module: "cotizaciones" };
  });
  app.post("/api/login", async (req, reply) => {
    const body = z
        .object({ username, password: z.string().max(128) })
        .parse(req.body),
      ip = req.ip,
      limit = attempts.get(ip);
    if (limit && limit.until > Date.now() && limit.count >= 10)
      throw fail("Demasiados intentos. Espera 15 minutos.", 429);
    const row = (
      await pool.query("SELECT * FROM users WHERE username=$1", [body.username])
    ).rows[0];
    if (
      !row ||
      !row.active ||
      (row.locked_until && new Date(row.locked_until) > new Date()) ||
      !verifyPassword(body.password, row.password_hash)
    ) {
      const a =
        limit && limit.until > Date.now()
          ? limit
          : { count: 0, until: Date.now() + 900000 };
      a.count++;
      attempts.set(ip, a);
      if (row)
        await pool.query(
          "UPDATE users SET failed=failed+1,locked_until=CASE WHEN failed>=4 THEN now()+interval '15 minutes' ELSE locked_until END WHERE id=$1",
          [row.id],
        );
      await pool.query(
        "INSERT INTO events(actor,action,input,result) VALUES($1,$2,$3,$4)",
        [
          body.username,
          "loginFailed",
          { username: body.username },
          { accepted: false },
        ],
      );
      throw fail(
        "Usuario o contraseña incorrectos, o cuenta bloqueada temporalmente",
        401,
      );
    }
    await pool.query(
      "UPDATE users SET failed=0,locked_until=null WHERE id=$1",
      [row.id],
    );
    attempts.delete(ip);
    const token = randomBytes(32).toString("hex");
    await pool.query(
      "INSERT INTO sessions VALUES($1,$2,now()+interval '8 hours')",
      [sha(token), row.id],
    );
    reply.setCookie("hpi_quotes", token, {
      httpOnly: true,
      sameSite: "strict",
      path: "/",
      secure: process.env.COOKIE_SECURE === "true",
      maxAge: 28800,
    });
    await pool.query(
      "INSERT INTO events(actor,action,input,result) VALUES($1,$2,$3,$4)",
      [row.username, "login", { username: row.username }, { accepted: true }],
    );
    return { ok: true };
  });
  app.get("/api/me", async (req) => user(req));
  app.post("/api/logout", async (req, reply) => {
    await pool.query("DELETE FROM sessions WHERE token_hash=$1", [
      sha(req.cookies.hpi_quotes ?? ""),
    ]);
    reply.clearCookie("hpi_quotes", { path: "/" });
    return { ok: true };
  });
  app.post("/api/password", async (req, reply) => {
    const body = z
        .object({
          current: z.string().max(128),
          password: z.string().min(12).max(128),
        })
        .parse(req.body),
      u = user(req),
      old = (
        await pool.query("SELECT password_hash FROM users WHERE id=$1", [u.id])
      ).rows[0];
    if (body.current === body.password)
      throw fail("La nueva contraseña debe ser diferente de la actual");
    if (!verifyPassword(body.current, old.password_hash))
      throw fail("La contraseña actual no coincide", 403);
    await pool.query(
      "UPDATE users SET password_hash=$2,must_change=false WHERE id=$1",
      [u.id, hashPassword(body.password)],
    );
    await pool.query("DELETE FROM sessions WHERE user_id=$1", [u.id]);
    reply.clearCookie("hpi_quotes", { path: "/" });
    await pool.query(
      "INSERT INTO events(actor,action,input,result) VALUES($1,$2,$3,$4)",
      [u.username, "passwordChanged", {}, { sessionsRevoked: true }],
    );
    return { ok: true };
  });
  app.get("/api/users", async (req) => {
    admin(req);
    return (
      await pool.query(
        "SELECT id,username,name,role,active,must_change FROM users ORDER BY name",
      )
    ).rows;
  });
  app.post("/api/users", async (req) => {
    admin(req);
    const b = z
      .object({
        username,
        name: z.string().trim().min(1).max(100),
        role: z.enum(["admin", "sales", "viewer"]),
        password: z.string().min(12).max(128),
      })
      .parse(req.body);
    const row = (
      await pool.query(
        "INSERT INTO users(id,username,name,role,password_hash) VALUES($1,$2,$3,$4,$5) RETURNING id,username,name,role",
        [randomUUID(), b.username, b.name, b.role, hashPassword(b.password)],
      )
    ).rows[0];
    await pool.query(
      "INSERT INTO events(actor,action,input,result) VALUES($1,$2,$3,$4)",
      [
        user(req).username,
        "userCreated",
        { username: b.username, name: b.name, role: b.role },
        row,
      ],
    );
    return row;
  });
  app.patch("/api/users/:id", async (req) => {
    admin(req);
    const b = z
        .object({
          role: z.enum(["admin", "sales", "viewer"]),
          active: z.boolean(),
          password: z.string().min(12).max(128).optional(),
        })
        .parse(req.body),
      target = (req.params as any).id;
    if (target === user(req).id)
      throw fail(
        "Usa tu perfil para cambiar tu clave; otro administrador puede ajustar tus permisos",
      );
    const db = await pool.connect();
    try {
      await db.query("BEGIN");
      await db.query("LOCK TABLE users IN SHARE ROW EXCLUSIVE MODE");
      const result = await db.query(
        "UPDATE users SET role=$2,active=$3,password_hash=COALESCE($4,password_hash),must_change=CASE WHEN $4 IS NULL THEN must_change ELSE true END WHERE id=$1 RETURNING username",
        [
          target,
          b.role,
          b.active,
          b.password ? hashPassword(b.password) : null,
        ],
      );
      if (!result.rowCount) throw fail("Usuario inexistente", 404);
      if (
        (
          await db.query(
            "SELECT count(*)::int AS count FROM users WHERE role='admin' AND active",
          )
        ).rows[0].count < 1
      )
        throw fail("Debe quedar al menos un administrador activo");
      await db.query("DELETE FROM sessions WHERE user_id=$1", [target]);
      await db.query(
        "INSERT INTO events(actor,action,input,result) VALUES($1,$2,$3,$4)",
        [
          user(req).username,
          "userUpdated",
          {
            id: target,
            role: b.role,
            active: b.active,
            passwordReset: !!b.password,
          },
          { username: result.rows[0].username },
        ],
      );
      await db.query("COMMIT");
      return { ok: true };
    } catch (e) {
      await db.query("ROLLBACK");
      throw e;
    } finally {
      db.release();
    }
  });
  app.get("/api/:space/state", async (req) => readState(pool, space(req)));
  app.post("/api/:space/commands", async (req) => {
    write(req);
    const b = z
      .object({
        key: z.string().uuid(),
        revision: z.number().int().nonnegative(),
        command: z.unknown(),
      })
      .parse(req.body);
    return execute(
      pool,
      space(req),
      user(req).username,
      b.key,
      b.revision,
      b.command,
    );
  });
  app.get(
    "/api/:space/history",
    async (req) =>
      (
        await pool.query(
          "SELECT id,actor,action,input,result,created_at FROM events WHERE workspace=$1 OR workspace IS NULL ORDER BY id DESC LIMIT 200",
          [space(req)],
        )
      ).rows,
  );
  app.get("/api/:space/snapshots/:revision", async (req) => {
    const r = (
      await pool.query(
        "SELECT revision,payload,hash,created_at FROM snapshots WHERE workspace=$1 AND revision=$2",
        [
          space(req),
          z.coerce
            .number()
            .int()
            .nonnegative()
            .parse((req.params as any).revision),
        ],
      )
    ).rows[0];
    if (!r) throw fail("Versión inexistente", 404);
    return r;
  });
  app.post("/api/demo/seed", async (req) => {
    write(req);
    const db = await pool.connect();
    try {
      await db.query("BEGIN");
      const row = (
        await db.query(
          "SELECT revision,payload FROM workspaces WHERE name='demo' FOR UPDATE",
        )
      ).rows[0];
      if (row.payload.ots.length)
        throw fail(
          "La demostración ya contiene datos; se conserva su historial",
          409,
        );
      const s = demoState(),
        rev = row.revision + 1;
      await db.query(
        "UPDATE workspaces SET payload=$1,revision=$2 WHERE name='demo'",
        [s, rev],
      );
      await db.query(
        "INSERT INTO snapshots(workspace,revision,payload,hash) VALUES('demo',$1,$2,$3)",
        [rev, s, digest(s)],
      );
      await db.query(
        "INSERT INTO events(workspace,actor,action,input,result) VALUES('demo',$1,'demoSeed',$2,$3)",
        [user(req).username, { synthetic: true }, { revision: rev }],
      );
      await db.query("COMMIT");
      return { ok: true };
    } catch (e) {
      await db.query("ROLLBACK");
      throw e;
    } finally {
      db.release();
    }
  });
  app.get(
    "/api/:space/attachments",
    async (req) =>
      (
        await pool.query(
          "SELECT id,source_id,name,mime,size,sha256,actor,created_at FROM attachments WHERE workspace=$1 ORDER BY created_at",
          [space(req)],
        )
      ).rows,
  );
  app.post("/api/:space/attachments/:sourceId", async (req) => {
    write(req);
    const sp = space(req),
      sourceId = (req.params as any).sourceId,
      s = await readState(pool, sp);
    if (!s.state.messages.some((m) => m.id === sourceId))
      throw fail("Fuente inexistente", 404);
    const file = await req.file();
    if (!file) throw fail("Selecciona un archivo");
    const bytes = await file.toBuffer();
    let mime = "";
    if (bytes.subarray(0, 5).toString() === "%PDF-") mime = "application/pdf";
    else if (
      bytes
        .subarray(0, 8)
        .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
    )
      mime = "image/png";
    else if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255)
      mime = "image/jpeg";
    else if (
      file.filename.toLowerCase().endsWith(".txt") &&
      !bytes.includes(0)
    ) {
      try {
        new TextDecoder("utf-8", { fatal: true }).decode(bytes);
        mime = "text/plain";
      } catch {}
    }
    if (!mime)
      throw fail(
        "Sólo PDF, PNG, JPEG o TXT UTF-8. El contenido debe coincidir con el tipo.",
      );
    const aid = randomUUID(),
      hash = createHash("sha256").update(bytes).digest("hex"),
      name = file.filename.replace(/[\\/\r\n\x00-\x1f"]/g, "_").slice(0, 180),
      db = await pool.connect();
    try {
      await db.query("BEGIN");
      await db.query(
        "INSERT INTO attachments(id,workspace,source_id,name,mime,size,sha256,bytes,actor) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)",
        [
          aid,
          sp,
          sourceId,
          name,
          mime,
          bytes.length,
          hash,
          bytes,
          user(req).username,
        ],
      );
      await db.query(
        "INSERT INTO events(workspace,actor,action,input,result) VALUES($1,$2,$3,$4,$5)",
        [
          sp,
          user(req).username,
          "attachmentAdded",
          { sourceId, name, size: bytes.length },
          { id: aid, sha256: hash },
        ],
      );
      await db.query("COMMIT");
      return { id: aid, sha256: hash };
    } catch (e) {
      await db.query("ROLLBACK");
      throw e;
    } finally {
      db.release();
    }
  });
  app.get("/api/:space/attachments/:id", async (req, reply) => {
    const row = (
      await pool.query(
        "SELECT * FROM attachments WHERE workspace=$1 AND id=$2",
        [space(req), (req.params as any).id],
      )
    ).rows[0];
    if (!row) throw fail("Archivo inexistente", 404);
    reply
      .type(row.mime)
      .header(
        "Content-Disposition",
        `attachment; filename="${encodeURIComponent(row.name)}"`,
      );
    return row.bytes;
  });
  app.post("/api/:space/extractions", async (req) => {
    write(req);
    const sp = space(req),
      s = await readState(pool, sp),
      p = validateExtraction(s.state, req.body),
      eid = randomUUID(),
      source = s.state.messages.find((m) => m.id === p.sourceId)!;
    await pool.query(
      "INSERT INTO extractions(id,workspace,source_id,actor,input_hash,payload) VALUES($1,$2,$3,$4,$5,$6)",
      [eid, sp, p.sourceId, user(req).username, digest(source), p],
    );
    await pool.query(
      "INSERT INTO events(workspace,actor,action,input,result) VALUES($1,$2,$3,$4,$5)",
      [
        sp,
        user(req).username,
        "extractionValidated",
        p,
        { id: eid, applied: false },
      ],
    );
    return { id: eid, proposal: p, applied: false };
  });
  app.get(
    "/api/:space/extractions",
    async (req) =>
      (
        await pool.query(
          "SELECT id,source_id,actor,provider,input_hash,payload,created_at FROM extractions WHERE workspace=$1 ORDER BY created_at DESC",
          [space(req)],
        )
      ).rows,
  );
  app.get("/api/:space/notifications", async (req) => {
    const sp = space(req);
    const s = await readState(pool, sp);
    const rows = (
      await pool.query(
        "SELECT * FROM notifications WHERE workspace=$1 ORDER BY created_at DESC LIMIT 100",
        [sp],
      )
    ).rows;
    return rows.filter((n) =>
      s.state.reminders.some(
        (r) => r.id === n.reminder_id && !r.done && r.dueAt === n.due_at,
      ),
    );
  });
  if (options.staticDir) {
    await app.register(staticPlugin, { root: resolve(options.staticDir) });
    app.setNotFoundHandler(async (req, reply) => {
      if (req.url.startsWith("/api/"))
        return reply.code(404).send({ error: "Ruta inexistente" });
      return reply.sendFile("index.html");
    });
  }
  return app;
}
