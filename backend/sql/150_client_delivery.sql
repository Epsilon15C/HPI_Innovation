CREATE TABLE IF NOT EXISTS local_hpi.client_deliveries (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),request_key uuid NOT NULL UNIQUE,
 report_id text NOT NULL REFERENCES local_hpi.saved_evaluations(id),revision integer NOT NULL,
 pdf_id uuid NOT NULL REFERENCES local_hpi.report_files(id),projection jsonb NOT NULL,sha256 text NOT NULL,
 token_hash text NOT NULL UNIQUE CHECK(length(token_hash)=64),client_name text NOT NULL,issued_by text NOT NULL,
 expires_at timestamptz NOT NULL,created_at timestamptz NOT NULL DEFAULT now(),revoked_at timestamptz
);
CREATE INDEX IF NOT EXISTS client_deliveries_report ON local_hpi.client_deliveries(report_id,created_at DESC);
CREATE TABLE IF NOT EXISTS local_hpi.access_sessions (
 token_hash text PRIMARY KEY CHECK(length(token_hash)=64),role text NOT NULL CHECK(role IN ('worker','client')),
 username text,delivery_id uuid REFERENCES local_hpi.client_deliveries(id),expires_at timestamptz NOT NULL,
 CHECK((role='worker' AND delivery_id IS NULL) OR (role='client' AND delivery_id IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS access_sessions_expiry ON local_hpi.access_sessions(expires_at);
CREATE OR REPLACE FUNCTION local_hpi.immutable_delivery() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP='DELETE' OR (to_jsonb(NEW)-'revoked_at') IS DISTINCT FROM (to_jsonb(OLD)-'revoked_at') THEN RAISE EXCEPTION 'Entregas inmutables'; END IF;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS client_deliveries_immutable ON local_hpi.client_deliveries;
CREATE TRIGGER client_deliveries_immutable BEFORE UPDATE OR DELETE ON local_hpi.client_deliveries FOR EACH ROW EXECUTE FUNCTION local_hpi.immutable_delivery();
