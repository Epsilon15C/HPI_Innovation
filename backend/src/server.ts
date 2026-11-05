import Fastify from "fastify";
import cors from "@fastify/cors";
import multipart from "@fastify/multipart";
import { config } from "./config/env.js";
import { evaluationRoutes } from "./routes/evaluationRoutes.js";
import { aiRoutes } from "./routes/aiRoutes.js";
import { pool } from "./db/index.js";

const fastify = Fastify({
  logger: {
    transport: {
      target: "pino-pretty",
      options: {
        translateTime: "HH:MM:ss Z",
        ignore: "pid,hostname",
      },
    },
  },
});

async function main() {
  try {
    // 1. Plugins principales
    await fastify.register(cors, {
      origin: config.corsOrigin,
      methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    });

    await fastify.register(multipart, {
      limits: {
        fileSize: 50 * 1024 * 1024, // 50 MB
      },
    });

    // 2. Ruta de comprobación de salud (Health check)
    fastify.get("/api/health", async () => {
      let dbStatus = "disconnected";
      try {
        const res = await pool.query("SELECT 1 AS ok");
        if (res.rows?.[0]?.ok === 1) dbStatus = "connected";
      } catch (err) {
        dbStatus = "unreachable";
      }

      return {
        status: "ok",
        service: "hpi-backend-fastify",
        timestamp: new Date().toISOString(),
        database: dbStatus,
      };
    });

    // 3. Registrar rutas de negocio HPI
    await fastify.register(evaluationRoutes);
    await fastify.register(aiRoutes);

    // 4. Iniciar servidor HTTP
    await fastify.listen({ port: config.port, host: config.host });
    console.log(
      `[HPI-Backend] Servidor Fastify activo en http://${config.host}:${config.port}`,
    );
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
}

// Cierre ordenado
const closeGracefully = async (signal: string) => {
  console.log(`[HPI-Backend] Señal ${signal} recibida, cerrando servidor...`);
  await fastify.close();
  await pool.end();
  process.exit(0);
};

process.on("SIGINT", () => closeGracefully("SIGINT"));
process.on("SIGTERM", () => closeGracefully("SIGTERM"));

main();
