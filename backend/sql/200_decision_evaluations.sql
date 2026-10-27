CREATE TABLE IF NOT EXISTS local_hpi.decision_evaluations (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 report_id text NOT NULL, report_revision integer NOT NULL, component_id text NOT NULL,
 config_version bigint NOT NULL REFERENCES local_hpi.work_classification_configs(version),
 input_sha256 text NOT NULL CHECK(length(input_sha256)=64),
 data jsonb NOT NULL CHECK(jsonb_typeof(data)='object'),
 created_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(report_id,report_revision) REFERENCES local_hpi.saved_evaluation_versions(id,revision)
);
CREATE INDEX IF NOT EXISTS decision_evaluation_report ON local_hpi.decision_evaluations(report_id,created_at DESC);
DROP TRIGGER IF EXISTS decision_evaluations_immutable ON local_hpi.decision_evaluations;
CREATE TRIGGER decision_evaluations_immutable BEFORE UPDATE OR DELETE ON local_hpi.decision_evaluations
 FOR EACH ROW EXECUTE FUNCTION local_hpi.immutable_export();
