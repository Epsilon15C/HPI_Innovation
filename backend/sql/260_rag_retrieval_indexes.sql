CREATE TABLE IF NOT EXISTS local_hpi.rag_retrieval_indexes (
 sha256 text PRIMARY KEY CHECK(sha256 ~ '^[a-f0-9]{64}$'),
 created_at timestamptz NOT NULL DEFAULT now(),
 data jsonb NOT NULL CHECK(jsonb_typeof(data)='object')
);
DROP TRIGGER IF EXISTS rag_retrieval_indexes_immutable ON local_hpi.rag_retrieval_indexes;
CREATE TRIGGER rag_retrieval_indexes_immutable BEFORE UPDATE OR DELETE ON local_hpi.rag_retrieval_indexes
 FOR EACH ROW EXECUTE FUNCTION local_hpi.immutable_export();
