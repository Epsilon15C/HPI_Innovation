CREATE TABLE IF NOT EXISTS local_hpi.client_portals (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),customer_id uuid NOT NULL UNIQUE REFERENCES local_hpi.customers(id),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS local_hpi.client_portal_deliveries (
 delivery_id uuid PRIMARY KEY REFERENCES local_hpi.client_deliveries(id),
 portal_id uuid NOT NULL REFERENCES local_hpi.client_portals(id),issued_by text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS client_portal_deliveries_portal ON local_hpi.client_portal_deliveries(portal_id);
CREATE TABLE IF NOT EXISTS local_hpi.client_portal_links (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),portal_id uuid NOT NULL REFERENCES local_hpi.client_portals(id),
 request_key uuid NOT NULL UNIQUE,token_hash text NOT NULL UNIQUE CHECK(length(token_hash)=64),issued_by text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),expires_at timestamptz NOT NULL,revoked_at timestamptz
);
CREATE TABLE IF NOT EXISTS local_hpi.client_portal_sessions (
 token_hash text PRIMARY KEY CHECK(length(token_hash)=64),link_id uuid NOT NULL REFERENCES local_hpi.client_portal_links(id),
 expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS client_portal_sessions_expiry ON local_hpi.client_portal_sessions(expires_at);
CREATE OR REPLACE FUNCTION local_hpi.immutable_portal_membership() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'El vínculo de la entrega es inmutable'; END $$;
DROP TRIGGER IF EXISTS portal_membership_immutable ON local_hpi.client_portal_deliveries;
CREATE TRIGGER portal_membership_immutable BEFORE UPDATE OR DELETE ON local_hpi.client_portal_deliveries FOR EACH ROW EXECUTE FUNCTION local_hpi.immutable_portal_membership();
DROP TRIGGER IF EXISTS portal_identity_immutable ON local_hpi.client_portals;
CREATE TRIGGER portal_identity_immutable BEFORE UPDATE OR DELETE ON local_hpi.client_portals FOR EACH ROW EXECUTE FUNCTION local_hpi.immutable_portal_membership();
DROP TRIGGER IF EXISTS portal_links_immutable ON local_hpi.client_portal_links;
CREATE TRIGGER portal_links_immutable BEFORE UPDATE OR DELETE ON local_hpi.client_portal_links FOR EACH ROW EXECUTE FUNCTION local_hpi.immutable_delivery();
