CREATE TABLE IF NOT EXISTS local_hpi.rag_context_reviews (
 id uuid PRIMARY KEY,
 context_id uuid NOT NULL REFERENCES local_hpi.rag_contexts(id),
 revision integer NOT NULL CHECK(revision>0),
 purpose text NOT NULL CHECK(purpose IN ('evaluation','qa')),
 package_sha256 text NOT NULL CHECK(length(package_sha256)=64),
 request_sha256 text NOT NULL CHECK(length(request_sha256)=64),
 created_by text,
 created_at timestamptz NOT NULL DEFAULT now(),
 data jsonb NOT NULL CHECK(jsonb_typeof(data)='object'),
 UNIQUE(context_id,revision)
);
CREATE INDEX IF NOT EXISTS rag_context_review_latest ON local_hpi.rag_context_reviews(context_id,purpose,revision DESC);
DROP TRIGGER IF EXISTS rag_context_reviews_immutable ON local_hpi.rag_context_reviews;
CREATE TRIGGER rag_context_reviews_immutable BEFORE UPDATE OR DELETE ON local_hpi.rag_context_reviews
 FOR EACH ROW EXECUTE FUNCTION local_hpi.immutable_export();
