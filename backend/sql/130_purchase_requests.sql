BEGIN;
CREATE TABLE IF NOT EXISTS local_hpi.purchase_requests (
 id uuid PRIMARY KEY,
 number bigint GENERATED ALWAYS AS IDENTITY,
 code text GENERATED ALWAYS AS ('SOL-' || lpad(number::text,GREATEST(6,length(number::text)),'0')) STORED UNIQUE,
 draft_key uuid NOT NULL UNIQUE,
 creation_sha256 text NOT NULL,
 source_report_id text,
 source_revision integer,
 source jsonb NOT NULL,
 revision integer NOT NULL DEFAULT 1 CHECK(revision>0),
 data jsonb NOT NULL,
 sha256 text NOT NULL,
 updated_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(source_report_id,source_revision) REFERENCES local_hpi.saved_evaluation_versions(id,revision),
 CHECK((source_report_id IS NULL)=(source_revision IS NULL))
);
CREATE TABLE IF NOT EXISTS local_hpi.purchase_request_versions (
 id uuid NOT NULL REFERENCES local_hpi.purchase_requests(id),
 revision integer NOT NULL,
 data jsonb NOT NULL,
 sha256 text NOT NULL,
 saved_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(id,revision)
);
DROP TRIGGER IF EXISTS purchase_versions_immutable ON local_hpi.purchase_request_versions;
CREATE TRIGGER purchase_versions_immutable BEFORE UPDATE OR DELETE ON local_hpi.purchase_request_versions FOR EACH ROW EXECUTE FUNCTION local_hpi.immutable_export();
COMMIT;
