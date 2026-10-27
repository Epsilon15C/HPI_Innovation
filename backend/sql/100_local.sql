CREATE SCHEMA IF NOT EXISTS local_hpi;
CREATE TABLE IF NOT EXISTS local_hpi.saved_evaluations (
 id text PRIMARY KEY CHECK(length(id) BETWEEN 1 AND 100), revision integer NOT NULL CHECK(revision>0),
 content jsonb NOT NULL CHECK(jsonb_typeof(content)='object'), sha256 text NOT NULL,
 saved_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS local_hpi.saved_evaluation_versions (
 id text NOT NULL REFERENCES local_hpi.saved_evaluations(id), revision integer NOT NULL,
 content jsonb NOT NULL, sha256 text NOT NULL, saved_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(id,revision)
);
ALTER TABLE local_hpi.saved_evaluations ADD COLUMN IF NOT EXISTS editing_status text NOT NULL DEFAULT 'borrador' CHECK(editing_status IN ('borrador','finalizado'));
ALTER TABLE local_hpi.saved_evaluation_versions ADD COLUMN IF NOT EXISTS editing_status text NOT NULL DEFAULT 'borrador' CHECK(editing_status IN ('borrador','finalizado'));
CREATE TABLE IF NOT EXISTS local_hpi.field_dictionary (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 kind text NOT NULL CHECK(kind IN ('marca','modelo_componente','modelo_maquina','descripcion_componente','descripcion_maquina','aplicacion')),
 value text NOT NULL CHECK(length(trim(value)) BETWEEN 1 AND 250), normalized text NOT NULL,
 brand text NOT NULL DEFAULT '', brand_key text NOT NULL DEFAULT '',
 occurrences integer NOT NULL DEFAULT 0 CHECK(occurrences>=0), source_ots text[] NOT NULL DEFAULT '{}',
 origin text NOT NULL CHECK(origin IN ('informes','manual')), created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(kind,normalized,brand_key)
);
CREATE TABLE IF NOT EXISTS local_hpi.work_orders (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), code text NOT NULL UNIQUE CHECK(length(trim(code))>0),
 name text NOT NULL CHECK(length(trim(name))>0), name_generated boolean NOT NULL DEFAULT true,
 origin text NOT NULL CHECK(origin IN ('informes_historicos','prueba_local')),
 review_status text NOT NULL DEFAULT 'pendiente_revision' CHECK(review_status='pendiente_revision'),
 header jsonb NOT NULL CHECK(jsonb_typeof(header)='object'), source_ids uuid[] NOT NULL DEFAULT '{}',
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS local_hpi.sources (
 id uuid PRIMARY KEY, sha256 text NOT NULL UNIQUE CHECK(sha256 ~ '^[0-9a-f]{64}$'), filename text NOT NULL,
 metadata jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE local_hpi.work_orders ADD COLUMN IF NOT EXISTS header_sources jsonb NOT NULL DEFAULT '{}';
CREATE SEQUENCE IF NOT EXISTS local_hpi.quotation_number_seq;
CREATE TABLE IF NOT EXISTS local_hpi.quotation_numbers (
 report_key text PRIMARY KEY CHECK(length(trim(report_key)) BETWEEN 1 AND 100),
 number bigint NOT NULL UNIQUE DEFAULT nextval('local_hpi.quotation_number_seq'),
 created_at timestamptz NOT NULL DEFAULT now()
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
CREATE TABLE IF NOT EXISTS local_hpi.customers (
 id uuid PRIMARY KEY, revision integer NOT NULL DEFAULT 1 CHECK(revision>0),
 data jsonb NOT NULL CHECK(jsonb_typeof(data)='object'), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS customer_ruc_unique ON local_hpi.customers ((data->>'ruc')) WHERE COALESCE(data->>'ruc','')<>'';
ALTER TABLE local_hpi.work_orders ADD COLUMN IF NOT EXISTS customer_id uuid REFERENCES local_hpi.customers(id);
ALTER TABLE local_hpi.work_orders ADD COLUMN IF NOT EXISTS revision integer NOT NULL DEFAULT 1;
ALTER TABLE local_hpi.work_orders ADD COLUMN IF NOT EXISTS bulletins jsonb NOT NULL DEFAULT '[]';
ALTER TABLE local_hpi.work_orders DROP CONSTRAINT IF EXISTS work_orders_origin_check;
ALTER TABLE local_hpi.work_orders ADD CONSTRAINT work_orders_origin_check CHECK(origin IN ('informes_historicos','prueba_local','manual_local'));
ALTER TABLE local_hpi.quotation_numbers ADD COLUMN IF NOT EXISTS work_order_id uuid REFERENCES local_hpi.work_orders(id);
ALTER TABLE local_hpi.quotation_numbers ADD COLUMN IF NOT EXISTS customer_id uuid REFERENCES local_hpi.customers(id);
ALTER TABLE local_hpi.quotation_numbers ADD COLUMN IF NOT EXISTS contact_snapshot jsonb;
CREATE INDEX IF NOT EXISTS local_corpus_payload ON local_hpi.corpus_chunks USING gin(payload);
-- Exports are append-only even if an application later tries to modify them.
CREATE OR REPLACE FUNCTION local_hpi.immutable_export() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'Exportaciones inmutables'; END $$;
DROP TRIGGER IF EXISTS exports_immutable ON local_hpi.exports;
CREATE TRIGGER exports_immutable BEFORE UPDATE OR DELETE ON local_hpi.exports FOR EACH ROW EXECUTE FUNCTION local_hpi.immutable_export();

-- Local identifiers are assigned once; they do not replace ERP or technical revisions.
ALTER TABLE local_hpi.customers ADD COLUMN IF NOT EXISTS number bigint GENERATED ALWAYS AS IDENTITY;
ALTER TABLE local_hpi.customers ADD COLUMN IF NOT EXISTS code text GENERATED ALWAYS AS ('CLI-' || lpad(number::text,GREATEST(6,length(number::text)),'0')) STORED;
CREATE UNIQUE INDEX IF NOT EXISTS customers_code_unique ON local_hpi.customers(code);
ALTER TABLE local_hpi.field_dictionary ADD COLUMN IF NOT EXISTS revision integer NOT NULL DEFAULT 1;
CREATE TABLE IF NOT EXISTS local_hpi.equipment (
 id uuid PRIMARY KEY, number bigint GENERATED ALWAYS AS IDENTITY,
 code text GENERATED ALWAYS AS ('EQ-' || lpad(number::text,GREATEST(6,length(number::text)),'0')) STORED UNIQUE,
 revision integer NOT NULL DEFAULT 1 CHECK(revision>0), customer_id uuid REFERENCES local_hpi.customers(id),
 data jsonb NOT NULL CHECK(jsonb_typeof(data)='object'), updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE local_hpi.saved_evaluations ADD COLUMN IF NOT EXISTS number bigint GENERATED ALWAYS AS IDENTITY;
ALTER TABLE local_hpi.saved_evaluations ADD COLUMN IF NOT EXISTS document_code text GENERATED ALWAYS AS ('INF-' || lpad(number::text,GREATEST(6,length(number::text)),'0')) STORED;
CREATE UNIQUE INDEX IF NOT EXISTS saved_document_code_unique ON local_hpi.saved_evaluations(document_code);
CREATE TABLE IF NOT EXISTS local_hpi.report_files (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), number bigint GENERATED ALWAYS AS IDENTITY,
 code text GENERATED ALWAYS AS ('ARC-' || lpad(number::text,GREATEST(6,length(number::text)),'0')) STORED UNIQUE,
 report_id text NOT NULL, revision integer NOT NULL, format text NOT NULL CHECK(format IN ('docx','pdf')),
 filename text NOT NULL, sha256 text NOT NULL, size integer NOT NULL CHECK(size>0 AND size<=31457280),
 bytes bytea NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(report_id,revision) REFERENCES local_hpi.saved_evaluation_versions(id,revision),
 UNIQUE(report_id,revision,format,sha256)
);
CREATE INDEX IF NOT EXISTS report_files_by_report ON local_hpi.report_files(report_id,created_at DESC);
DROP TRIGGER IF EXISTS report_files_immutable ON local_hpi.report_files;
CREATE TRIGGER report_files_immutable BEFORE UPDATE OR DELETE ON local_hpi.report_files FOR EACH ROW EXECUTE FUNCTION local_hpi.immutable_export();
