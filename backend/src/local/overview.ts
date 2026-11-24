import type { FastifyInstance } from 'fastify';
import { pool } from './store.js';
import {
  buildReportOverview,
  buildAssessmentOverview,
  type AssessmentQuery,
  type OverviewReason,
  type OverviewProjection,
} from './report-overview.js';
// One PostgreSQL statement projects only metadata; image bytes/text/recipes never enter this response pipeline.
const projection = `SELECT statement_timestamp() AS "asOf",COALESCE(jsonb_agg(r ORDER BY r."savedAt" DESC,r.id),'[]') AS reports FROM (
 SELECT s.id,s.document_code AS "documentCode",s.revision,s.saved_at AS "savedAt",s.editing_status AS "editingStatus",
 COALESCE(s.content->>'ot','') ot,COALESCE(s.content->>'cliente','') cliente,COALESCE(s.content->>'descripcion','') title,
 CASE WHEN s.content->'recepcionFoto' IS NOT NULL AND s.content->'recepcionFoto'<>'null'::jsonb THEN 1 ELSE 0 END AS "arrivalPhotos",
 jsonb_array_length(COALESCE(s.content#>'{assemblyView,points}','[]'::jsonb)) AS points,
 s.content->>'workClassificationRunId' AS "legacyRunId",
 COALESCE((SELECT jsonb_agg(jsonb_build_object('id',p->>'id','number',n,'componentId',(SELECT part->>'componentId' FROM jsonb_array_elements(COALESCE(s.content#>'{assemblyView,parts}','[]'::jsonb)) part WHERE part->>'id'=p->>'partId' LIMIT 1),'photoCount',jsonb_array_length(p->'photoIds'),'assessment',p->>'workAssessment','levels',p->'workAssessments','independent',COALESCE(p->'workAssessmentIndependent'='true'::jsonb,false),'source',p->'workAssessmentSource') ORDER BY n) FROM jsonb_array_elements(COALESCE(s.content#>'{assemblyView,points}','[]'::jsonb)) WITH ORDINALITY AS pins(p,n)),'[]'::jsonb) AS "pointDetails",
 COALESCE((SELECT jsonb_agg(jsonb_build_object('id',c->>'id','label',concat_ws(' · ',c->>'tipo',NULLIF(c->>'posicion','')),
 'photoCount',jsonb_array_length(c->'fotos'),'hasObservation',length(btrim(COALESCE(c->>'comentario','')))>0,'hasRecommendation',length(btrim(COALESCE(c->>'recomendacion','')))>0,
 'assessment',c->>'workAssessment','levels',c->'workAssessments','source',c->'workAssessmentSource','stale',COALESCE(c#>>'{workAssessmentSource,status}'='stale',false)) ORDER BY n)
 FROM jsonb_array_elements(s.content->'componentesEvaluados') WITH ORDINALITY AS items(c,n)),'[]'::jsonb) components
 FROM local_hpi.saved_evaluations s WHERE s.deleted_at IS NULL
) r`;
export function registerOverview(app: FastifyInstance) {
  app.get(
    '/api/local/overview/assessments',
    {
      schema: {
        querystring: {
          type: 'object',
          additionalProperties: false,
          properties: {
            q: { type: 'string', maxLength: 160 },
            page: { type: 'integer', minimum: 1, maximum: 100000 },
            kind: { enum: ['component', 'point'] },
            state: { enum: ['current', 'stale', 'unclassified'] },
            origin: { enum: ['manual', 'classification', 'legacy', 'none'] },
            bucket: { enum: ['good', 'minor', 'work', 'mixed', 'pending'] },
          },
        },
      },
    },
    async (req, reply) => {
      const result = (await pool.query(projection)).rows[0],
        q = req.query as AssessmentQuery & { q?: string };
      reply.header('Cache-Control', 'no-store');
      return buildAssessmentOverview(result.reports, result.asOf.toISOString(), {
        ...q,
        query: q.q,
      });
    },
  );
  app.get(
    '/api/local/overview',
    {
      schema: {
        querystring: {
          type: 'object',
          additionalProperties: false,
          properties: {
            page: { type: 'integer', minimum: 1, maximum: 100000 },
            q: { type: 'string', maxLength: 160 },
            reason: {
              enum: ['components', 'photos', 'observation', 'recommendation', 'classification'],
            },
          },
        },
      },
    },
    async (req, reply) => {
      const result = (await pool.query(projection)).rows[0],
        q = req.query as { q?: string; reason?: OverviewReason; page?: number };
      reply.header('Cache-Control', 'no-store');
      return buildReportOverview(
        result.reports as OverviewProjection[],
        result.asOf.toISOString(),
        q.q,
        q.reason,
        q.page,
      );
    },
  );
}
