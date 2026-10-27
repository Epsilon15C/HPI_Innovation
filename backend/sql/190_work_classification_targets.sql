CREATE TABLE IF NOT EXISTS local_hpi.work_classification_target_links (
 report_id text NOT NULL, revision integer NOT NULL,
 kind text NOT NULL CHECK(kind IN ('component','point')), target_id text NOT NULL,
 run_id uuid NOT NULL REFERENCES local_hpi.work_classification_runs(id),
 status text NOT NULL CHECK(status IN ('current','stale')), applied jsonb NOT NULL,
 source_input_hash text NOT NULL CHECK(length(source_input_hash)=64),
 current_input_hash text NOT NULL CHECK(length(current_input_hash)=64),
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(report_id,revision,kind,target_id),
 FOREIGN KEY(report_id,revision) REFERENCES local_hpi.saved_evaluation_versions(id,revision)
);
DROP TRIGGER IF EXISTS work_classification_target_links_immutable ON local_hpi.work_classification_target_links;
CREATE TRIGGER work_classification_target_links_immutable BEFORE UPDATE OR DELETE ON local_hpi.work_classification_target_links
 FOR EACH ROW EXECUTE FUNCTION local_hpi.immutable_export();
