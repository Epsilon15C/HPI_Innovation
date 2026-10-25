CREATE TABLE IF NOT EXISTS local_hpi.rag_retrieval_datasets (
 id uuid PRIMARY KEY,
 snapshot_sha256 text NOT NULL UNIQUE CHECK(length(snapshot_sha256)=64),
 created_by text,
 created_at timestamptz NOT NULL DEFAULT now(),
 data jsonb NOT NULL CHECK(jsonb_typeof(data)='object')
);
DROP TRIGGER IF EXISTS rag_retrieval_datasets_immutable ON local_hpi.rag_retrieval_datasets;
CREATE TRIGGER rag_retrieval_datasets_immutable BEFORE UPDATE OR DELETE ON local_hpi.rag_retrieval_datasets
 FOR EACH ROW EXECUTE FUNCTION local_hpi.immutable_export();
