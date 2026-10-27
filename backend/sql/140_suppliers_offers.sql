BEGIN;
CREATE TABLE IF NOT EXISTS local_hpi.suppliers (
 id uuid PRIMARY KEY, revision integer NOT NULL CHECK(revision>0),
 normalized_name text NOT NULL UNIQUE, data jsonb NOT NULL, origin jsonb NOT NULL,
 sha256 text NOT NULL, updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS local_hpi.supplier_versions (
 id uuid NOT NULL REFERENCES local_hpi.suppliers(id),revision integer NOT NULL,
 data jsonb NOT NULL,origin jsonb NOT NULL,sha256 text NOT NULL,saved_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(id,revision)
);
CREATE TABLE IF NOT EXISTS local_hpi.item_offers (
 id uuid PRIMARY KEY, draft_key uuid NOT NULL UNIQUE,creation_sha256 text NOT NULL,
 request_id uuid NOT NULL REFERENCES local_hpi.purchase_requests(id),request_revision integer NOT NULL,
 item_id uuid NOT NULL,supplier_id uuid REFERENCES local_hpi.suppliers(id),
 revision integer NOT NULL DEFAULT 1 CHECK(revision>0),item_snapshot jsonb NOT NULL,supplier_snapshot jsonb,
 data jsonb NOT NULL,numeric_price numeric(18,4) CHECK(numeric_price>=0),numeric_quantity numeric(18,4) CHECK(numeric_quantity>=0),
 sha256 text NOT NULL,updated_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(request_id,request_revision) REFERENCES local_hpi.purchase_request_versions(id,revision)
);
CREATE INDEX IF NOT EXISTS offers_request_item ON local_hpi.item_offers(request_id,item_id);
CREATE TABLE IF NOT EXISTS local_hpi.item_offer_versions (
 id uuid NOT NULL REFERENCES local_hpi.item_offers(id),revision integer NOT NULL,
 data jsonb NOT NULL,snapshot jsonb NOT NULL,sha256 text NOT NULL,saved_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(id,revision)
);
DROP TRIGGER IF EXISTS supplier_versions_immutable ON local_hpi.supplier_versions;
CREATE TRIGGER supplier_versions_immutable BEFORE UPDATE OR DELETE ON local_hpi.supplier_versions FOR EACH ROW EXECUTE FUNCTION local_hpi.immutable_export();
DROP TRIGGER IF EXISTS item_offer_versions_immutable ON local_hpi.item_offer_versions;
CREATE TRIGGER item_offer_versions_immutable BEFORE UPDATE OR DELETE ON local_hpi.item_offer_versions FOR EACH ROW EXECUTE FUNCTION local_hpi.immutable_export();
COMMIT;
