-- Corrección única de la preselección inicial, no parte de reimportación rutinaria.
-- No toca originales, evidencia, texto ni borradores guardados por el usuario.
WITH candidates AS (
 SELECT r.id,
 COALESCE(jsonb_agg(p.photo ORDER BY p.n) FILTER(WHERE e.width>=200 AND e.height>=120),'[]'::jsonb) AS selected
 FROM local_hpi.reports r
 CROSS JOIN LATERAL jsonb_array_elements(r.content->'components'->0->'photos') WITH ORDINALITY p(photo,n)
 JOIN local_hpi.evidence e ON e.id=(p.photo->>'evidenceId')::uuid
 WHERE r.source_id IS NOT NULL AND r.revision=1 AND r.status='borrador'
 AND jsonb_array_length(r.content->'components')=1
 AND r.content->'components'->0->>'observation'=''
 AND r.content->'components'->0->>'recommendation'=''
 AND NOT EXISTS(SELECT 1 FROM local_hpi.exports x WHERE x.report_id=r.id)
 GROUP BY r.id
)
UPDATE local_hpi.reports r SET content=jsonb_set(content,'{components,0,photos}',c.selected),revision=revision+1,updated_at=now()
FROM candidates c WHERE r.id=c.id AND r.content->'components'->0->'photos'<>c.selected;
