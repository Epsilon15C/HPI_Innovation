import { FastifyPluginAsync } from 'fastify';
import { query, withTransaction } from '../db/index.js';
import { normalizeCil, normalizeOt, calculateNextCil } from '../utils/cilNormalizer.js';
import { validateSubmitToReview } from '../services/validationService.js';
import { generateDocxReport } from '../services/docGenService.js';
import { EvaluationPayload, Status } from '../types/backend.js';

export const evaluationRoutes: FastifyPluginAsync = async (fastify) => {

  // 1. Listar todas las evaluaciones con filtros
  fastify.get('/api/evaluations', async (request, reply) => {
    const { status, q } = request.query as { status?: string; q?: string };
    let sql = `
      SELECT e.id, e.ev_number, e.ot_number, e.cil_raw, e.cil_normalized, 
             e.status, e.current_revision, e.created_at, e.updated_at,
             d.payload->>'cliente' AS cliente
      FROM evaluations e
      LEFT JOIN evaluation_drafts d ON d.evaluation_id = e.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (status && status !== 'Todos') {
      params.push(status);
      sql += ` AND e.status = $${params.length}`;
    }

    if (q) {
      params.push(`%${q.toLowerCase()}%`);
      sql += ` AND (
        LOWER(e.ev_number) LIKE $${params.length} OR 
        LOWER(e.ot_number) LIKE $${params.length} OR 
        LOWER(e.cil_raw) LIKE $${params.length} OR 
        LOWER(COALESCE(d.payload->>'cliente', '')) LIKE $${params.length}
      )`;
    }

    sql += ' ORDER BY e.created_at DESC';
    const result = await query(sql, params);
    return result.rows;
  });

  // 2. Obtener detalle completo de una evaluación
  fastify.get('/api/evaluations/:id', async (request, reply) => {
    const { id } = request.params as { id: string };

    const evalRes = await query(
      `SELECT e.*, d.payload 
       FROM evaluations e
       LEFT JOIN evaluation_drafts d ON d.evaluation_id = e.id
       WHERE e.id = $1`,
      [id]
    );

    if (evalRes.rowCount === 0) {
      return reply.status(404).send({ error: 'Evaluación no encontrada' });
    }

    const row = evalRes.rows[0];

    // Obtener historial de emisiones
    const issuesRes = await query(
      `SELECT revision_no, ev_number, docx_filename, pdf_filename, issued_at 
       FROM evaluation_issues 
       WHERE evaluation_id = $1 
       ORDER BY revision_no ASC`,
      [id]
    );

    return {
      id: row.id,
      ev: row.ev_number,
      ot: row.ot_number,
      cil: row.cil_raw,
      estado: row.status,
      revision: row.current_revision,
      ...row.payload,
      emitidos: issuesRes.rows.map(
        i => `Emisión Oficial R${String(i.revision_no).padStart(2, '0')} · ${new Date(i.issued_at).toLocaleString('es-PE')}`
      )
    };
  });

  // 3. Crear nuevo borrador (D-HPI-023: se permite completamente vacío)
  fastify.post('/api/drafts', async (request, reply) => {
    const payload = (request.body as EvaluationPayload) || {};

    const otRaw = payload.ot || '';
    const otNorm = normalizeOt(otRaw);

    return await withTransaction(async (client) => {
      // Generar correlativo EV atómico mediante la secuencia oficial de PostgreSQL
      const evRes = await client.query(`SELECT next_ev_number() AS ev`);
      const evNumber = evRes.rows[0].ev;

      // Insertar en evaluations (identificador universal: ev_number y UUID id)
      const evalInsert = await client.query(
        `INSERT INTO evaluations (ev_number, ot_number, cil_raw, cil_normalized, status, current_revision)
         VALUES ($1, $2, $3, $4, 'Borrador', 1)
         RETURNING id, ev_number, status, current_revision`,
        [evNumber, otNorm, payload.cil || '', normalizeCil(payload.cil || '')]
      );
      const evalId = evalInsert.rows[0].id;

      // Guardar contenido del borrador
      await client.query(
        `INSERT INTO evaluation_drafts (evaluation_id, payload)
         VALUES ($1, $2)`,
        [evalId, JSON.stringify({ ...payload, ev: evNumber })]
      );

      // Auditoría
      await client.query(
        `INSERT INTO audit_events (evaluation_id, event_type, details)
         VALUES ($1, 'DRAFT_CREATED', $2)`,
        [evalId, JSON.stringify({ ev: evNumber })]
      );

      return reply.status(201).send({
        id: evalId,
        ev: evNumber,
        estado: 'Borrador',
        revision: 1
      });
    });
  });

  // 4. Actualizar borrador
  fastify.put('/api/drafts/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const payload = (request.body as EvaluationPayload) || {};
    const otNorm = normalizeOt(payload.ot || '');

    return await withTransaction(async (client) => {
      await client.query(
        `UPDATE evaluations 
         SET ot_number = COALESCE(NULLIF($1, ''), ot_number),
             cil_raw = COALESCE(NULLIF($2, ''), cil_raw),
             cil_normalized = COALESCE(NULLIF($3, ''), cil_normalized),
             updated_at = NOW()
         WHERE id = $4`,
        [otNorm, payload.cil || '', normalizeCil(payload.cil || ''), id]
      );

      await client.query(
        `UPDATE evaluation_drafts 
         SET payload = $1, updated_at = NOW()
         WHERE evaluation_id = $2`,
        [JSON.stringify(payload), id]
      );

      return reply.send({ success: true, id, message: 'Borrador actualizado correctamente' });
    });
  });

  // 5. Enviar borrador a revisión técnica (Validación de mínimos)
  fastify.post('/api/drafts/:id/submit', async (request, reply) => {
    const { id } = request.params as { id: string };

    const draftRes = await query(
      `SELECT payload FROM evaluation_drafts WHERE evaluation_id = $1`,
      [id]
    );

    if (draftRes.rowCount === 0) {
      return reply.status(404).send({ error: 'Borrador no encontrado' });
    }

    const payload: EvaluationPayload = draftRes.rows[0].payload;
    const missing = validateSubmitToReview(payload);

    if (missing.length > 0) {
      return reply.status(400).send({
        error: 'Requisitos incompletos para enviar a revisión',
        missing
      });
    }

    await withTransaction(async (client) => {
      await client.query(
        `UPDATE evaluations SET status = 'En revisión', updated_at = NOW() WHERE id = $1`,
        [id]
      );
      await client.query(
        `INSERT INTO audit_events (evaluation_id, event_type) VALUES ($1, 'SUBMITTED_TO_REVIEW')`,
        [id]
      );
    });

    return { success: true, estado: 'En revisión' };
  });

  // 6. Aprobar evaluación (D-HPI-025 / D-HPI-027: sin roles, requiere pareja DOCX/PDF)
  fastify.post('/api/evaluations/:id/approve', async (request, reply) => {
    const { id } = request.params as { id: string };

    const evalRes = await query(
      `SELECT e.status, e.current_revision, d.payload 
       FROM evaluations e 
       LEFT JOIN evaluation_drafts d ON d.evaluation_id = e.id
       WHERE e.id = $1`,
      [id]
    );

    if (evalRes.rowCount === 0) return reply.status(404).send({ error: 'Evaluación no encontrada' });
    const row = evalRes.rows[0];

    if (row.status !== 'En revisión') {
      return reply.status(400).send({ error: 'La evaluación debe encontrarse en estado "En revisión"' });
    }

    const payload: EvaluationPayload = row.payload || {};
    if (!payload.docx || !payload.pdf) {
      return reply.status(400).send({ error: 'Se requiere registrar la pareja documental completa (DOCX y PDF)' });
    }

    await withTransaction(async (client) => {
      await client.query(
        `UPDATE evaluations SET status = 'Aprobada', updated_at = NOW() WHERE id = $1`,
        [id]
      );
      await client.query(
        `INSERT INTO audit_events (evaluation_id, event_type) VALUES ($1, 'APPROVED')`,
        [id]
      );
    });

    return { success: true, estado: 'Aprobada' };
  });

  // 7. Emitir evaluación oficialmente (Emisión histórica inmutable)
  fastify.post('/api/evaluations/:id/issue', async (request, reply) => {
    const { id } = request.params as { id: string };

    const evalRes = await query(
      `SELECT e.ev_number, e.status, e.current_revision, d.payload 
       FROM evaluations e 
       LEFT JOIN evaluation_drafts d ON d.evaluation_id = e.id
       WHERE e.id = $1`,
      [id]
    );

    if (evalRes.rowCount === 0) return reply.status(404).send({ error: 'Evaluación no encontrada' });
    const row = evalRes.rows[0];

    if (row.status !== 'Aprobada') {
      return reply.status(400).send({ error: 'Solo se pueden emitir evaluaciones con aprobación vigente' });
    }

    const payload: EvaluationPayload = row.payload || {};

    return await withTransaction(async (client) => {
      // Guardar emisión inmutable
      await client.query(
        `INSERT INTO evaluation_issues 
         (evaluation_id, revision_no, ev_number, docx_filename, docx_hash, pdf_filename, pdf_hash, snapshot)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          id,
          row.current_revision,
          row.ev_number,
          payload.docx || 'documento.docx',
          'SIMULATED_DOCX_SHA256',
          payload.pdf || 'documento.pdf',
          'SIMULATED_PDF_SHA256',
          JSON.stringify(payload)
        ]
      );

      await client.query(
        `UPDATE evaluations SET status = 'Emitida', updated_at = NOW() WHERE id = $1`,
        [id]
      );

      await client.query(
        `INSERT INTO audit_events (evaluation_id, event_type, details)
         VALUES ($1, 'ISSUED', $2)`,
        [id, JSON.stringify({ revision: row.current_revision })]
      );

      return { success: true, estado: 'Emitida', revision: row.current_revision };
    });
  });

  // 8. Reabrir evaluación (D-HPI-026: motivo obligatorio, genera nueva revisión)
  fastify.post('/api/evaluations/:id/reopen', async (request, reply) => {
    const { id } = request.params as { id: string };
    const { reason } = (request.body as { reason?: string }) || {};

    if (!reason || !reason.trim()) {
      return reply.status(400).send({ error: 'El motivo de reapertura es estrictamente obligatorio' });
    }

    const evalRes = await query(
      `SELECT e.status, e.current_revision, d.payload 
       FROM evaluations e 
       LEFT JOIN evaluation_drafts d ON d.evaluation_id = e.id
       WHERE e.id = $1`,
      [id]
    );

    if (evalRes.rowCount === 0) return reply.status(404).send({ error: 'Evaluación no encontrada' });
    const row = evalRes.rows[0];

    if (row.status !== 'Aprobada' && row.status !== 'Emitida') {
      return reply.status(400).send({ error: 'Solo se pueden reabrir evaluaciones aprobadas o emitidas' });
    }

    const nextRevision = row.current_revision + 1;
    const currentPayload = row.payload || {};

    return await withTransaction(async (client) => {
      // Guardar snapshot de la revisión previa en evaluation_revisions
      await client.query(
        `INSERT INTO evaluation_revisions 
         (evaluation_id, revision_no, status, snapshot, reopen_reason)
         VALUES ($1, $2, $3, $4, $5)`,
        [id, row.current_revision, row.status, JSON.stringify(currentPayload), reason.trim()]
      );

      // Actualizar evaluación a nuevo borrador
      await client.query(
        `UPDATE evaluations 
         SET status = 'Borrador', current_revision = $1, updated_at = NOW() 
         WHERE id = $2`,
        [nextRevision, id]
      );

      // Resetear pareja de documentos para la nueva revisión en el borrador
      currentPayload.docx = '';
      currentPayload.pdf = '';
      currentPayload.motivo = reason.trim();

      await client.query(
        `UPDATE evaluation_drafts SET payload = $1, updated_at = NOW() WHERE evaluation_id = $2`,
        [JSON.stringify(currentPayload), id]
      );

      await client.query(
        `INSERT INTO audit_events (evaluation_id, event_type, reason, details)
         VALUES ($1, 'REOPENED', $2, $3)`,
        [id, reason.trim(), JSON.stringify({ nueva_revision: nextRevision })]
      );

      return {
        success: true,
        estado: 'Borrador',
        nueva_revision: nextRevision,
        mensaje: `Evaluación reabierta exitosamente. Iniciada revisión R${String(nextRevision).padStart(2, '0')}.`
      };
    });
  });

  // 9. Generar y descargar Word de trabajo (DOCX) usando el generador Python
  fastify.post('/api/evaluations/:id/generate-docx', async (request, reply) => {
    const { id } = request.params as { id: string };
    const bodyPayload = request.body as EvaluationPayload | undefined;

    let payload: EvaluationPayload;

    if (bodyPayload && Object.keys(bodyPayload).length > 0) {
      payload = bodyPayload;
    } else {
      const evalRes = await query(
        `SELECT d.payload FROM evaluations e 
         LEFT JOIN evaluation_drafts d ON d.evaluation_id = e.id 
         WHERE e.id = $1`,
        [id]
      );
      if (evalRes.rowCount === 0) {
        return reply.status(404).send({ error: 'Evaluación no encontrada' });
      }
      payload = evalRes.rows[0].payload || {};
    }

    try {
      const result = await generateDocxReport(id, payload);
      reply.header('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
      reply.header('Content-Disposition', `attachment; filename="${result.fileName}"`);
      return reply.send(result.buffer);
    } catch (err: any) {
      request.log.error(err);
      return reply.status(500).send({ 
        error: 'Error al generar el documento Word', 
        details: err.message 
      });
    }
  });
};

