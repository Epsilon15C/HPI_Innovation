CREATE EXTENSION IF NOT EXISTS vector;
CREATE TABLE IF NOT EXISTS local_hpi.rag_sources (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),origin_key text NOT NULL UNIQUE,title text NOT NULL,
 kind text NOT NULL CHECK(kind IN ('corpus','catalogo','learning','manual','excluido')),
 original_sha256 text NOT NULL,content_sha256 text NOT NULL,
 validation_status text NOT NULL CHECK(validation_status IN ('valid','quarantine')),
 issue text NOT NULL DEFAULT '',enabled boolean NOT NULL DEFAULT false,revision integer NOT NULL DEFAULT 1,
 review_note text NOT NULL DEFAULT '',updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK(NOT enabled OR validation_status='valid')
);
CREATE TABLE IF NOT EXISTS local_hpi.rag_source_versions (
 source_id uuid NOT NULL REFERENCES local_hpi.rag_sources(id),content_sha256 text NOT NULL,
 manifest jsonb NOT NULL,created_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(source_id,content_sha256)
);
CREATE TABLE IF NOT EXISTS local_hpi.rag_chunks (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),source_id uuid NOT NULL,source_version text NOT NULL,
 chunk_key text NOT NULL,kind text NOT NULL CHECK(kind IN ('comentario','recomendacion','conclusion','trabajo','hallazgo','referencia')),
 component text NOT NULL DEFAULT '',component_key text NOT NULL DEFAULT '',report_id text,
 text text NOT NULL CHECK(length(text)>0 AND length(text)<=1200),embedding_text text NOT NULL,
 embedding_sha256 text NOT NULL,reference jsonb NOT NULL,created_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(source_id,source_version) REFERENCES local_hpi.rag_source_versions(source_id,content_sha256),
 UNIQUE(source_id,source_version,chunk_key)
);
CREATE INDEX IF NOT EXISTS rag_chunks_source ON local_hpi.rag_chunks(source_id,source_version);
CREATE INDEX IF NOT EXISTS rag_chunks_text ON local_hpi.rag_chunks USING gin(to_tsvector('spanish',text));
CREATE TABLE IF NOT EXISTS local_hpi.rag_models (
 key text PRIMARY KEY,profile jsonb NOT NULL,dimensions integer NOT NULL CHECK(dimensions BETWEEN 1 AND 4096),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS local_hpi.rag_embeddings (
 chunk_id uuid NOT NULL REFERENCES local_hpi.rag_chunks(id),model_key text NOT NULL REFERENCES local_hpi.rag_models(key),
 text_sha256 text NOT NULL,dimensions integer NOT NULL,embedding vector NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(chunk_id,model_key),
 CHECK(vector_dims(embedding)=dimensions AND abs(vector_norm(embedding)-1)<0.02)
);
CREATE INDEX IF NOT EXISTS rag_embeddings_reuse ON local_hpi.rag_embeddings(model_key,text_sha256);
CREATE TABLE IF NOT EXISTS local_hpi.rag_jobs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),kind text NOT NULL CHECK(kind IN ('sync','index','pipeline')),
 status text NOT NULL DEFAULT 'queued' CHECK(status IN ('queued','running','completed','failed','cancelled')),
 stage text NOT NULL DEFAULT 'En cola',processed integer NOT NULL DEFAULT 0,total integer NOT NULL DEFAULT 0,
 reused integer NOT NULL DEFAULT 0,details jsonb NOT NULL DEFAULT '{}',error text NOT NULL DEFAULT '',
 cancel_requested boolean NOT NULL DEFAULT false,claim_token uuid,lease_until timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(),started_at timestamptz,finished_at timestamptz,updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS rag_active_job_kind ON local_hpi.rag_jobs(kind) WHERE status IN ('queued','running');
CREATE TABLE IF NOT EXISTS local_hpi.rag_admin_audit (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),action text NOT NULL,entity_id uuid,data jsonb NOT NULL DEFAULT '{}',created_at timestamptz NOT NULL DEFAULT now()
);
DROP TRIGGER IF EXISTS rag_versions_immutable ON local_hpi.rag_source_versions;
CREATE TRIGGER rag_versions_immutable BEFORE UPDATE OR DELETE ON local_hpi.rag_source_versions FOR EACH ROW EXECUTE FUNCTION local_hpi.immutable_export();
DROP TRIGGER IF EXISTS rag_chunks_immutable ON local_hpi.rag_chunks;
CREATE TRIGGER rag_chunks_immutable BEFORE UPDATE OR DELETE ON local_hpi.rag_chunks FOR EACH ROW EXECUTE FUNCTION local_hpi.immutable_export();
DROP TRIGGER IF EXISTS rag_models_immutable ON local_hpi.rag_models;
CREATE TRIGGER rag_models_immutable BEFORE UPDATE OR DELETE ON local_hpi.rag_models FOR EACH ROW EXECUTE FUNCTION local_hpi.immutable_export();
DROP TRIGGER IF EXISTS rag_audit_immutable ON local_hpi.rag_admin_audit;
CREATE TRIGGER rag_audit_immutable BEFORE UPDATE OR DELETE ON local_hpi.rag_admin_audit FOR EACH ROW EXECUTE FUNCTION local_hpi.immutable_export();
