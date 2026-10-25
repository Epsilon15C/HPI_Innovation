CREATE TABLE IF NOT EXISTS local_hpi.text_guard_evaluations (
 id uuid PRIMARY KEY,
 created_at timestamptz NOT NULL DEFAULT now(),
 created_by text,
 data jsonb NOT NULL CHECK(jsonb_typeof(data)='object')
);
DROP TRIGGER IF EXISTS text_guard_evaluations_immutable ON local_hpi.text_guard_evaluations;
CREATE TRIGGER text_guard_evaluations_immutable BEFORE UPDATE OR DELETE ON local_hpi.text_guard_evaluations
 FOR EACH ROW EXECUTE FUNCTION local_hpi.immutable_export();
