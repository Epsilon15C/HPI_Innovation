-- Read-only. Source matching is a provenance check, not technical relevance.
-- Legacy rows stay untouched. A current match does not prove a historical defect.
WITH contexts AS (
 SELECT x.id,x.report_id,x.data,
  coalesce(x.data#>>'{input,originExclusion,policy}'='document-origin-v1',false) AS scoped,
  jsonb_array_length(coalesce(x.data#>'{input,originExclusion,documents}','[]'::jsonb)) AS documents,
  ARRAY(SELECT d->>'sha256' FROM jsonb_array_elements(coalesce(x.data#>'{input,originExclusion,documents}','[]'::jsonb)) d) AS hashes
 FROM local_hpi.rag_contexts x
), refs AS (
 SELECT x.id,x.scoped,x.hashes,v AS reference,c.report_id,c.reference AS chunk_reference,s.original_sha256,
  (c.id IS NULL OR s.content_sha256 IS DISTINCT FROM v->>'sourceVersion' OR NOT coalesce(s.enabled,false)) AS unavailable
 FROM contexts x CROSS JOIN LATERAL jsonb_array_elements(x.data#>'{package,references}') v
 LEFT JOIN local_hpi.rag_chunks c ON c.id::text=v->>'id'
 LEFT JOIN local_hpi.rag_sources s ON s.id=c.source_id
), current_matches AS (
 SELECT r.*,
  (coalesce(r.original_sha256=ANY(r.hashes),false)
   OR coalesce(r.reference->>'sourceSha256'=ANY(r.hashes),false)
   OR coalesce(r.chunk_reference->>'sha256'=ANY(r.hashes),false)
   OR EXISTS(SELECT 1 FROM local_hpi.saved_evaluations linked JOIN local_hpi.sources origin ON origin.id::text=linked.content->>'sourceId' WHERE linked.id=r.report_id AND origin.sha256=ANY(r.hashes))
   OR EXISTS(SELECT 1 FROM local_hpi.saved_evaluation_versions historical JOIN local_hpi.sources origin ON origin.id::text=historical.content->>'sourceId' WHERE historical.id=r.report_id AND historical.revision::text=r.chunk_reference->>'revision' AND (nullif(r.chunk_reference->>'sha256','') IS NULL OR historical.sha256=r.chunk_reference->>'sha256') AND origin.sha256=ANY(r.hashes))) AS origin_match
 FROM refs r
)
SELECT jsonb_build_object(
 'contexts', (SELECT count(*) FROM contexts),
 'scopedContexts', (SELECT count(*) FROM contexts WHERE scoped),
 'legacyContexts', (SELECT count(*) FROM contexts WHERE NOT scoped),
 'scopedWithDocuments', (SELECT count(*) FROM contexts WHERE scoped AND documents>0),
 'scopedWithoutDocuments', (SELECT count(*) FROM contexts WHERE scoped AND documents=0),
 'scopedReferences', (SELECT count(*) FROM current_matches WHERE scoped),
 'scopedOriginMatchesNow', (SELECT count(*) FROM current_matches WHERE scoped AND origin_match),
 'scopedUnavailableReferencesNow', (SELECT count(*) FROM current_matches WHERE scoped AND unavailable),
 'legacyCurrentSourceMatches', (SELECT count(*) FROM refs r JOIN contexts x ON x.id=r.id JOIN local_hpi.saved_evaluations e ON e.id=x.report_id JOIN local_hpi.sources original ON original.id::text=e.content->>'sourceId' WHERE NOT r.scoped AND r.reference->>'sourceSha256'=original.sha256)
);
