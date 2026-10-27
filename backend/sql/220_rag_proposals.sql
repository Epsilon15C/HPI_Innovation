CREATE TABLE IF NOT EXISTS local_hpi.rag_proposals (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), context_id uuid NOT NULL REFERENCES local_hpi.rag_contexts(id),
 provider text NOT NULL CHECK(provider IN ('references','openai')), request_key text NOT NULL CHECK(length(request_key)=64),
 data jsonb NOT NULL CHECK(jsonb_typeof(data)='object'),created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS rag_proposal_reuse ON local_hpi.rag_proposals(request_key) WHERE data->>'status' IN ('proposal','abstain');
DROP TRIGGER IF EXISTS rag_proposals_immutable ON local_hpi.rag_proposals;
CREATE TRIGGER rag_proposals_immutable BEFORE UPDATE OR DELETE ON local_hpi.rag_proposals FOR EACH ROW EXECUTE FUNCTION local_hpi.immutable_export();
