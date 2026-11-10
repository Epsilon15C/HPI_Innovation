import type { FastifyInstance } from "fastify";
import { pool } from "./store.js";

const metadata =
  'report_id AS "reportId",revision,schema_version AS "schemaVersion",document_code AS "documentCode",ot,ev,customer_name AS "customerName",source_sha256 AS "sourceSha256",source_saved_at AS "sourceSavedAt",editing_status AS "editingStatus",reported_status AS "reportedStatus",review_status AS "reviewStatus",training_eligible AS "trainingEligible",recorded_at AS "recordedAt"';
export function registerLearning(app: FastifyInstance) {
  app.get(
    "/api/local/learning-samples",
    {
      schema: {
        querystring: {
          type: "object",
          additionalProperties: false,
          properties: {
            ot: { type: "string", maxLength: 100 },
            limit: { type: "integer", minimum: 1, maximum: 100, default: 25 },
            offset: {
              type: "integer",
              minimum: 0,
              maximum: 100000,
              default: 0,
            },
          },
        },
      },
    },
    async (req) => {
      const query = req.query as { ot?: string; limit: number; offset: number };
      return (
        await pool.query(
          `SELECT ${metadata} FROM local_hpi.report_learning_samples WHERE ($1::text IS NULL OR ot=$1) ORDER BY recorded_at DESC,report_id,revision DESC LIMIT $2 OFFSET $3`,
          [query.ot ?? null, query.limit, query.offset],
        )
      ).rows;
    },
  );
  app.get(
    "/api/local/learning-samples/:key/:revision",
    {
      schema: {
        params: {
          type: "object",
          additionalProperties: false,
          required: ["key", "revision"],
          properties: {
            key: { type: "string", minLength: 1, maxLength: 100 },
            revision: { type: "integer", minimum: 1 },
          },
        },
      },
    },
    async (req, reply) => {
      const { key, revision } = req.params as { key: string; revision: number };
      const sample = (
        await pool.query(
          `SELECT ${metadata},values_json AS "values" FROM local_hpi.report_learning_samples WHERE report_id=$1 AND revision=$2`,
          [key, revision],
        )
      ).rows[0];
      if (!sample)
        return reply
          .code(404)
          .send({ error: "No hay muestra registrada para esa versión" });
      const events = (
        await pool.query(
          'SELECT e.id,e.kind,e.file_id AS "fileId",e.created_at AS "createdAt",f.code AS "fileCode",f.format,f.sha256 AS "fileSha256" FROM local_hpi.report_learning_events e LEFT JOIN local_hpi.report_files f ON f.id=e.file_id WHERE e.report_id=$1 AND e.revision=$2 ORDER BY e.created_at,e.id',
          [key, revision],
        )
      ).rows;
      return { ...sample, events };
    },
  );
}
