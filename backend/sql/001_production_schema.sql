-- HPI Manufacturing - Production Schema (local_hpi)
-- Schema consolidado definitivo para entorno local y producción.

CREATE SCHEMA IF NOT EXISTS local_hpi;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. EVALUACIONES E INFORMES GUARDADOS
-- ============================================================================

CREATE TABLE IF NOT EXISTS local_hpi.saved_evaluations (
  id text PRIMARY KEY CHECK(length(id) BETWEEN 1 AND 100),
  number bigint GENERATED ALWAYS AS IDENTITY,
  document_code text GENERATED ALWAYS AS ('INF-' || lpad(number::text, GREATEST(6, length(number::text)), '0')) STORED,
  revision integer NOT NULL DEFAULT 1 CHECK(revision > 0),
  content jsonb NOT NULL CHECK(jsonb_typeof(content) = 'object'),
  sha256 text NOT NULL,
  saved_at timestamptz NOT NULL DEFAULT now(),
  editing_status text NOT NULL DEFAULT 'borrador' CHECK(editing_status IN ('borrador', 'finalizado'))
);

-- Preserve history and tombstones created by earlier releases.
ALTER TABLE local_hpi.saved_evaluations ADD COLUMN IF NOT EXISTS deleted_at timestamptz;

CREATE TABLE IF NOT EXISTS local_hpi.saved_evaluation_versions (
  id text NOT NULL REFERENCES local_hpi.saved_evaluations(id),
  revision integer NOT NULL CHECK(revision > 0),
  content jsonb NOT NULL CHECK(jsonb_typeof(content) = 'object'),
  sha256 text NOT NULL,
  saved_at timestamptz NOT NULL DEFAULT now(),
  editing_status text NOT NULL DEFAULT 'borrador' CHECK(editing_status IN ('borrador', 'finalizado')),
  PRIMARY KEY(id, revision)
);

INSERT INTO local_hpi.saved_evaluation_versions (id, revision, content, sha256, saved_at, editing_status)
SELECT id, revision, content, sha256, saved_at, editing_status
FROM local_hpi.saved_evaluations
ON CONFLICT (id, revision) DO NOTHING;

CREATE UNIQUE INDEX IF NOT EXISTS saved_document_code_unique ON local_hpi.saved_evaluations(document_code);
CREATE INDEX IF NOT EXISTS saved_evaluations_saved_at ON local_hpi.saved_evaluations(saved_at DESC);

-- ============================================================================
-- 2. ARCHIVOS GENERADOS (Word / PDF)
-- ============================================================================

CREATE TABLE IF NOT EXISTS local_hpi.report_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  number bigint GENERATED ALWAYS AS IDENTITY,
  code text GENERATED ALWAYS AS ('ARC-' || lpad(number::text, GREATEST(6, length(number::text)), '0')) STORED UNIQUE,
  report_id text NOT NULL,
  revision integer NOT NULL CHECK(revision > 0),
  format text NOT NULL CHECK(format IN ('docx', 'pdf')),
  filename text NOT NULL,
  sha256 text NOT NULL CHECK(length(sha256) = 64),
  size integer NOT NULL CHECK(size > 0 AND size <= 31457280),
  bytes bytea NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY(report_id, revision) REFERENCES local_hpi.saved_evaluation_versions(id, revision),
  UNIQUE(report_id, revision, format, sha256)
);

CREATE INDEX IF NOT EXISTS report_files_report_idx ON local_hpi.report_files(report_id, created_at DESC);

-- ============================================================================
-- 2B. ACTIVOS BINARIOS DEDUPLICADOS (Fotografías y modelos CAD .glb)
-- ============================================================================

CREATE TABLE IF NOT EXISTS local_hpi.media_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sha256 text NOT NULL UNIQUE CHECK(length(sha256) = 64),
  kind text NOT NULL CHECK(kind IN ('photo', 'cad_glb')),
  mime_type text NOT NULL CHECK(mime_type IN ('image/jpeg', 'image/png', 'image/svg+xml', 'model/gltf-binary')),
  filename text NOT NULL CHECK(length(filename) BETWEEN 1 AND 255),
  size integer NOT NULL CHECK(size > 0 AND size <= 36700160),
  bytes bytea NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS media_assets_kind_created_idx ON local_hpi.media_assets(kind, created_at DESC);

-- ============================================================================
-- 3. CLIENTES Y DIRECTORIO
-- ============================================================================

CREATE TABLE IF NOT EXISTS local_hpi.customers (
  id uuid PRIMARY KEY,
  number bigint GENERATED ALWAYS AS IDENTITY,
  code text GENERATED ALWAYS AS ('CLI-' || lpad(number::text, GREATEST(6, length(number::text)), '0')) STORED UNIQUE,
  revision integer NOT NULL DEFAULT 1 CHECK(revision > 0),
  data jsonb NOT NULL CHECK(jsonb_typeof(data) = 'object'),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS customers_code_unique ON local_hpi.customers(code);
CREATE UNIQUE INDEX IF NOT EXISTS customer_ruc_unique ON local_hpi.customers ((data->>'ruc')) WHERE COALESCE(data->>'ruc', '') <> '';

-- ============================================================================
-- 4. CATÁLOGOS TÉCNICOS Y DICCIONARIO
-- ============================================================================

CREATE TABLE IF NOT EXISTS local_hpi.component_catalog (
  id uuid PRIMARY KEY,
  number bigint GENERATED ALWAYS AS IDENTITY,
  code text GENERATED ALWAYS AS ('CMP-' || lpad(number::text, GREATEST(6, length(number::text)), '0')) STORED UNIQUE,
  revision integer NOT NULL DEFAULT 1 CHECK(revision > 0),
  signature text NOT NULL UNIQUE CHECK(length(trim(signature)) > 0),
  data jsonb NOT NULL CHECK(jsonb_typeof(data) = 'object'),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS component_catalog_updated_idx ON local_hpi.component_catalog(updated_at DESC);

CREATE TABLE IF NOT EXISTS local_hpi.machine_catalog (
  id uuid PRIMARY KEY,
  number bigint GENERATED ALWAYS AS IDENTITY,
  code text GENERATED ALWAYS AS ('EQP-' || lpad(number::text, GREATEST(6, length(number::text)), '0')) STORED UNIQUE,
  revision integer NOT NULL DEFAULT 1 CHECK(revision > 0),
  signature text NOT NULL UNIQUE CHECK(length(trim(signature)) > 0),
  data jsonb NOT NULL CHECK(jsonb_typeof(data) = 'object'),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS machine_catalog_updated_idx ON local_hpi.machine_catalog(updated_at DESC);

CREATE TABLE IF NOT EXISTS local_hpi.field_dictionary (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  revision integer NOT NULL DEFAULT 1,
  kind text NOT NULL CHECK(kind IN ('marca', 'modelo_componente', 'modelo_maquina', 'descripcion_componente', 'descripcion_maquina', 'aplicacion')),
  value text NOT NULL CHECK(length(trim(value)) BETWEEN 1 AND 250),
  normalized text NOT NULL,
  brand text NOT NULL DEFAULT '',
  brand_key text NOT NULL DEFAULT '',
  occurrences integer NOT NULL DEFAULT 0 CHECK(occurrences >= 0),
  source_ots text[] NOT NULL DEFAULT '{}',
  origin text NOT NULL CHECK(origin IN ('informes', 'manual')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(kind, normalized, brand_key)
);

-- ============================================================================
-- 5. ENTREGAS A CLIENTE Y PORTAL DIGITAL
-- ============================================================================

CREATE TABLE IF NOT EXISTS local_hpi.client_deliveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_key uuid NOT NULL UNIQUE,
  report_id text NOT NULL REFERENCES local_hpi.saved_evaluations(id),
  revision integer NOT NULL,
  pdf_id uuid NOT NULL REFERENCES local_hpi.report_files(id),
  projection jsonb NOT NULL,
  sha256 text NOT NULL,
  token_hash text NOT NULL UNIQUE CHECK(length(token_hash) = 64),
  client_name text NOT NULL,
  issued_by text NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz
);

CREATE INDEX IF NOT EXISTS client_deliveries_report ON local_hpi.client_deliveries(report_id, created_at DESC);

CREATE TABLE IF NOT EXISTS local_hpi.client_portals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL UNIQUE REFERENCES local_hpi.customers(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS local_hpi.client_portal_deliveries (
  delivery_id uuid PRIMARY KEY REFERENCES local_hpi.client_deliveries(id),
  portal_id uuid NOT NULL REFERENCES local_hpi.client_portals(id),
  issued_by text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS client_portal_deliveries_portal ON local_hpi.client_portal_deliveries(portal_id);

CREATE TABLE IF NOT EXISTS local_hpi.client_portal_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  portal_id uuid NOT NULL REFERENCES local_hpi.client_portals(id),
  request_key uuid NOT NULL UNIQUE,
  token_hash text NOT NULL UNIQUE CHECK(length(token_hash) = 64),
  issued_by text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz
);

CREATE TABLE IF NOT EXISTS local_hpi.client_portal_sessions (
  token_hash text PRIMARY KEY CHECK(length(token_hash) = 64),
  link_id uuid NOT NULL REFERENCES local_hpi.client_portal_links(id),
  expires_at timestamptz NOT NULL
);

CREATE INDEX IF NOT EXISTS client_portal_sessions_expiry ON local_hpi.client_portal_sessions(expires_at);

-- ============================================================================
-- 6. SESIONES DE ACCESO (Personal / Trabajadores)
-- ============================================================================

CREATE TABLE IF NOT EXISTS local_hpi.access_sessions (
  token_hash text PRIMARY KEY CHECK(length(token_hash) = 64),
  role text NOT NULL CHECK(role IN ('worker', 'client')),
  username text,
  delivery_id uuid REFERENCES local_hpi.client_deliveries(id),
  expires_at timestamptz NOT NULL,
  CHECK((role = 'worker' AND delivery_id IS NULL) OR (role = 'client' AND delivery_id IS NOT NULL))
);

CREATE INDEX IF NOT EXISTS access_sessions_expiry ON local_hpi.access_sessions(expires_at);

-- ============================================================================
-- 7. FUNCIONES Y TRIGGERS DE SEGURIDAD / AUDITORÍA
-- ============================================================================

CREATE OR REPLACE FUNCTION local_hpi.immutable_delivery() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' OR (to_jsonb(NEW) - 'revoked_at') IS DISTINCT FROM (to_jsonb(OLD) - 'revoked_at') THEN
    RAISE EXCEPTION 'Entregas inmutables';
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS client_deliveries_immutable ON local_hpi.client_deliveries;
CREATE TRIGGER client_deliveries_immutable BEFORE UPDATE OR DELETE ON local_hpi.client_deliveries
  FOR EACH ROW EXECUTE FUNCTION local_hpi.immutable_delivery();

CREATE OR REPLACE FUNCTION local_hpi.immutable_portal_membership() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'El vínculo de la entrega es inmutable';
END $$;

DROP TRIGGER IF EXISTS portal_membership_immutable ON local_hpi.client_portal_deliveries;
CREATE TRIGGER portal_membership_immutable BEFORE UPDATE OR DELETE ON local_hpi.client_portal_deliveries
  FOR EACH ROW EXECUTE FUNCTION local_hpi.immutable_portal_membership();

DROP TRIGGER IF EXISTS portal_identity_immutable ON local_hpi.client_portals;
CREATE TRIGGER portal_identity_immutable BEFORE UPDATE OR DELETE ON local_hpi.client_portals
  FOR EACH ROW EXECUTE FUNCTION local_hpi.immutable_portal_membership();

DROP TRIGGER IF EXISTS portal_links_immutable ON local_hpi.client_portal_links;
CREATE TRIGGER portal_links_immutable BEFORE UPDATE OR DELETE ON local_hpi.client_portal_links
  FOR EACH ROW EXECUTE FUNCTION local_hpi.immutable_delivery();

CREATE OR REPLACE FUNCTION local_hpi.immutable_export() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'Exportaciones inmutables'; END $$;
DROP TRIGGER IF EXISTS report_files_immutable ON local_hpi.report_files;
CREATE TRIGGER report_files_immutable BEFORE UPDATE OR DELETE ON local_hpi.report_files
  FOR EACH ROW EXECUTE FUNCTION local_hpi.immutable_export();

DROP TRIGGER IF EXISTS learning_source_immutable ON local_hpi.saved_evaluation_versions;
CREATE TRIGGER learning_source_immutable BEFORE UPDATE OR DELETE ON local_hpi.saved_evaluation_versions
  FOR EACH ROW EXECUTE FUNCTION local_hpi.immutable_export();

DROP TRIGGER IF EXISTS media_assets_immutable ON local_hpi.media_assets;
CREATE TRIGGER media_assets_immutable BEFORE UPDATE OR DELETE ON local_hpi.media_assets
  FOR EACH ROW EXECUTE FUNCTION local_hpi.immutable_export();
