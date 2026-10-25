import { Pool } from "pg";
import { buildApp } from "./app.js";
import { tick } from "./db.js";
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL es obligatoria");
const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 5 }),
  app = await buildApp(pool, {
    bootstrapPassword: process.env.BOOTSTRAP_PASSWORD,
    staticDir: process.env.STATIC_DIR ?? "dist",
  });
await tick(pool);
const timer = setInterval(
  () =>
    tick(pool).catch(() => app.log.error("No se pudo procesar recordatorios")),
  30000,
);
timer.unref();
await app.listen({ host: "0.0.0.0", port: Number(process.env.PORT ?? 4310) });
for (const sig of ["SIGINT", "SIGTERM"])
  process.on(sig, async () => {
    clearInterval(timer);
    await app.close();
    await pool.end();
    process.exit(0);
  });
