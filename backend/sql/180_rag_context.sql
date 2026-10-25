CREATE TABLE IF NOT EXISTS local_hpi.rag_contexts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 report_id text NOT NULL, component_id text NOT NULL,
 policy text NOT NULL, package_sha256 text NOT NULL CHECK(length(package_sha256)=64),
 data jsonb NOT NULL CHECK(jsonb_typeof(data)='object'),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS rag_context_report ON local_hpi.rag_contexts(report_id,created_at DESC);
DROP TRIGGER IF EXISTS rag_contexts_immutable ON local_hpi.rag_contexts;
CREATE TRIGGER rag_contexts_immutable BEFORE UPDATE OR DELETE ON local_hpi.rag_contexts
 FOR EACH ROW EXECUTE FUNCTION local_hpi.immutable_export();
