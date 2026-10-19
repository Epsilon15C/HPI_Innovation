CREATE SCHEMA IF NOT EXISTS local_hpi;
CREATE TABLE IF NOT EXISTS local_hpi.sources (
 id uuid PRIMARY KEY, sha256 text NOT NULL UNIQUE CHECK(sha256 ~ '^[0-9a-f]{64}$'), filename text NOT NULL,
 metadata jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS local_hpi.source_pages (
 source_id uuid NOT NULL REFERENCES local_hpi.sources(id), page integer NOT NULL CHECK(page>0), text text NOT NULL,
 PRIMARY KEY(source_id,page)
);
CREATE TABLE IF NOT EXISTS local_hpi.evidence (
 id uuid PRIMARY KEY, source_id uuid REFERENCES local_hpi.sources(id), page integer CHECK(page>0), sha256 text NOT NULL,
 path text NOT NULL UNIQUE, mime text NOT NULL CHECK(mime IN ('image/png','image/jpeg')), width integer, height integer,
 classification text NOT NULL DEFAULT 'pendiente_revision'
);
CREATE TABLE IF NOT EXISTS local_hpi.reports (
 id uuid PRIMARY KEY, source_id uuid UNIQUE REFERENCES local_hpi.sources(id), ot text NOT NULL CHECK(length(trim(ot))>0),
 revision integer NOT NULL DEFAULT 1 CHECK(revision>0), status text NOT NULL DEFAULT 'borrador' CHECK(status IN ('borrador','pendiente_aprobacion')),
 content jsonb NOT NULL CHECK(jsonb_typeof(content)='object'), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS local_hpi.report_evidence (
 report_id uuid NOT NULL REFERENCES local_hpi.reports(id), evidence_id uuid NOT NULL REFERENCES local_hpi.evidence(id), PRIMARY KEY(report_id,evidence_id)
);
CREATE TABLE IF NOT EXISTS local_hpi.exports (
 id uuid PRIMARY KEY, report_id uuid NOT NULL REFERENCES local_hpi.reports(id), revision integer NOT NULL,
 status text NOT NULL CHECK(status='pendiente_aprobacion'), snapshot jsonb NOT NULL, sha256 text NOT NULL,
 html text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS local_hpi.corpus_chunks (
 id uuid PRIMARY KEY, source_id uuid NOT NULL REFERENCES local_hpi.sources(id), page integer NOT NULL,
 category text NOT NULL CHECK(category IN ('conclusiones','comentarios_recomendaciones','maquinado_recuperaciones')),
 payload jsonb NOT NULL, FOREIGN KEY(source_id,page) REFERENCES local_hpi.source_pages(source_id,page)
);
CREATE INDEX IF NOT EXISTS local_reports_ot ON local_hpi.reports(ot);
CREATE TABLE IF NOT EXISTS local_hpi.imports (
 source_system text NOT NULL, external_id text NOT NULL, payload_sha256 text NOT NULL,
 report_id uuid NOT NULL REFERENCES local_hpi.reports(id), created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(source_system,external_id)
);
CREATE INDEX IF NOT EXISTS local_corpus_category ON local_hpi.corpus_chunks(category);
CREATE INDEX IF NOT EXISTS local_corpus_payload ON local_hpi.corpus_chunks USING gin(payload);
-- Exports are append-only even if an application later tries to modify them.
CREATE OR REPLACE FUNCTION local_hpi.immutable_export() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'Exportaciones inmutables'; END $$;
DROP TRIGGER IF EXISTS exports_immutable ON local_hpi.exports;
CREATE TRIGGER exports_immutable BEFORE UPDATE OR DELETE ON local_hpi.exports FOR EACH ROW EXECUTE FUNCTION local_hpi.immutable_export();
