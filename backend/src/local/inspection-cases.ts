import type { FastifyInstance } from "fastify";
import { readFile, realpath } from "node:fs/promises";
import { resolve, sep } from "node:path";

export function registerInspectionCases(
  app: FastifyInstance,
  options: { root: string },
) {
  const missing = () =>
    Object.assign(new Error("Conjunto de casos no disponible"), {
      statusCode: 404,
    });
  async function file(relative: string) {
    try {
      const root = await realpath(options.root),
        path = await realpath(resolve(root, relative));
      if (!path.startsWith(root + sep)) throw missing();
      return await readFile(path);
    } catch (error: any) {
      if (error.code === "ENOENT" || error.statusCode === 404) throw missing();
      throw error;
    }
  }
  async function manifest() {
    const value = JSON.parse((await file("manifest.json")).toString());
    if (value.schemaVersion !== 1 || !Array.isArray(value.cases))
      throw Object.assign(new Error("Conjunto de casos inválido"), {
        statusCode: 503,
      });
    return value;
  }
  app.get("/api/local/inspection-cases", async (req, reply) => {
    if ((req.query as { download?: string }).download === "1")
      reply.header(
        "Content-Disposition",
        'attachment; filename="manifest.json"',
      );
    return reply.header("Cache-Control", "no-store").send(await manifest());
  });
  app.get("/api/local/inspection-cases/gallery", async (_req, reply) =>
    reply
      .header("Cache-Control", "no-store")
      .header("X-Content-Type-Options", "nosniff")
      .type("text/html; charset=utf-8")
      .send(await file("gallery.html")),
  );

  app.get("/api/local/inspection-cases/suggestions", async (_req, reply) => {
    const value = JSON.parse((await file("suggestions.json")).toString());
    if (
      value.version !== 1 ||
      !Array.isArray(value.cases) ||
      value.cases.length > 1000
    )
      throw Object.assign(new Error("Índice de sugerencias inválido"), {
        statusCode: 503,
      });
    return reply
      .header("Cache-Control", "no-store")
      .header("X-Content-Type-Options", "nosniff")
      .send(value);
  });
  app.get("/api/local/inspection-cases/exports/:name", async (req, reply) => {
    const { name } = req.params as { name: string };
    if (!["cases.csv", "cases.jsonl"].includes(name)) throw missing();
    return reply
      .header("Cache-Control", "no-store")
      .header("X-Content-Type-Options", "nosniff")
      .header("Content-Disposition", 'attachment; filename="' + name + '"')
      .type(
        name.endsWith(".csv")
          ? "text/csv; charset=utf-8"
          : "application/x-ndjson",
      )
      .send(await file(name));
  });
  app.get(
    "/api/local/inspection-cases/assets/:id/:name",
    async (req, reply) => {
      const { id, name } = req.params as { id: string; name: string };
      if (
        !/^CASO-\d{3}$/.test(id) ||
        !/^(original\.(jpg|png)|overview\.jpg|zone\.png|detail\.png|comparison\.jpg|recipe\.json)$/.test(
          name,
        )
      )
        throw missing();
      if (
        !(await manifest()).cases.some((item: { id: string }) => item.id === id)
      )
        throw missing();
      const mime = name.endsWith(".json")
        ? "application/json"
        : name.endsWith(".png")
          ? "image/png"
          : "image/jpeg";
      if ((req.query as { download?: string }).download === "1")
        reply.header(
          "Content-Disposition",
          'attachment; filename="' + id + "-" + name + '"',
        );
      return reply
        .header("Cache-Control", "no-store")
        .header("X-Content-Type-Options", "nosniff")
        .type(mime)
        .send(await file(id + "/" + name));
    },
  );
}
