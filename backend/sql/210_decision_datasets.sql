CREATE TABLE IF NOT EXISTS local_hpi.decision_datasets (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 config_version bigint NOT NULL REFERENCES local_hpi.work_classification_configs(version),
 data jsonb NOT NULL CHECK(jsonb_typeof(data)='object'),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS local_hpi.decision_dataset_reviews (
 dataset_id uuid NOT NULL REFERENCES local_hpi.decision_datasets(id),
 case_id text NOT NULL CHECK(length(case_id)=64), revision integer NOT NULL CHECK(revision>0),
 data jsonb NOT NULL CHECK(jsonb_typeof(data)='object'),
 created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(dataset_id,case_id,revision)
);
DROP TRIGGER IF EXISTS decision_datasets_immutable ON local_hpi.decision_datasets;
CREATE TRIGGER decision_datasets_immutable BEFORE UPDATE OR DELETE ON local_hpi.decision_datasets FOR EACH ROW EXECUTE FUNCTION local_hpi.immutable_export();
DROP TRIGGER IF EXISTS decision_dataset_reviews_immutable ON local_hpi.decision_dataset_reviews;
CREATE TRIGGER decision_dataset_reviews_immutable BEFORE UPDATE OR DELETE ON local_hpi.decision_dataset_reviews FOR EACH ROW EXECUTE FUNCTION local_hpi.immutable_export();
