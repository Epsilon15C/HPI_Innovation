CREATE TABLE IF NOT EXISTS local_hpi.work_classification_configs (
 version bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 active boolean NOT NULL DEFAULT false, data jsonb NOT NULL CHECK(jsonb_typeof(data)='object'),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS one_work_classifier_active ON local_hpi.work_classification_configs(active) WHERE active;
INSERT INTO local_hpi.work_classification_configs(active,data)
SELECT true,'{"engine":"semantic-local-v1","minScore":0.82,"minMargin":0.025,"provenance":"Criterios iniciales propuestos; revisión técnica pendiente. No constituyen ejemplos industriales validados.","examples":[{"id":"good-1","level":"good","text":"No se requiere reparación."},{"id":"good-2","level":"good","text":"El componente se encuentra en buen estado."},{"id":"minor-1","level":"minor","text":"Bruñido mínimo."},{"id":"minor-2","level":"minor","text":"Limpieza general."},{"id":"minor-3","level":"minor","text":"Realizar pulido general."},{"id":"minor-4","level":"minor","text":"Pulido general del pistón."},{"id":"work-1","level":"work","text":"Fabricar vástago."},{"id":"work-2","level":"work","text":"Fabricar cilindro."},{"id":"work-3","level":"work","text":"Rectificar y recuperar el alojamiento."},{"id":"work-4","level":"work","text":"Reemplazar el componente completo."}]}'::jsonb
WHERE NOT EXISTS(SELECT 1 FROM local_hpi.work_classification_configs);
CREATE TABLE IF NOT EXISTS local_hpi.work_classification_runs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), report_id text NOT NULL, input jsonb NOT NULL,
 input_hash text NOT NULL CHECK(length(input_hash)=64), config_version bigint NOT NULL REFERENCES local_hpi.work_classification_configs(version),
 engine text NOT NULL, model_key text NOT NULL, model_profile jsonb NOT NULL,
 status text NOT NULL CHECK(status IN ('ready','error')), results jsonb NOT NULL, error text,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS reusable_work_classification ON local_hpi.work_classification_runs(input_hash,config_version,engine,model_key) WHERE status='ready';
CREATE TABLE IF NOT EXISTS local_hpi.work_classification_report_links (
 report_id text NOT NULL, revision integer NOT NULL, run_id uuid NOT NULL REFERENCES local_hpi.work_classification_runs(id),
 applied jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(report_id,revision),
 FOREIGN KEY(report_id,revision) REFERENCES local_hpi.saved_evaluation_versions(id,revision)
);
CREATE OR REPLACE FUNCTION local_hpi.immutable_work_classifier_config() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN IF TG_OP='DELETE' OR (to_jsonb(NEW)-'active') IS DISTINCT FROM (to_jsonb(OLD)-'active') THEN RAISE EXCEPTION 'Crear una nueva versión del clasificador'; END IF; RETURN NEW; END $$;
DROP TRIGGER IF EXISTS work_classifier_config_immutable ON local_hpi.work_classification_configs;
CREATE TRIGGER work_classifier_config_immutable BEFORE UPDATE OR DELETE ON local_hpi.work_classification_configs FOR EACH ROW EXECUTE FUNCTION local_hpi.immutable_work_classifier_config();
DROP TRIGGER IF EXISTS work_classification_runs_immutable ON local_hpi.work_classification_runs;
CREATE TRIGGER work_classification_runs_immutable BEFORE UPDATE OR DELETE ON local_hpi.work_classification_runs FOR EACH ROW EXECUTE FUNCTION local_hpi.immutable_export();
DROP TRIGGER IF EXISTS work_classification_links_immutable ON local_hpi.work_classification_report_links;
CREATE TRIGGER work_classification_links_immutable BEFORE UPDATE OR DELETE ON local_hpi.work_classification_report_links FOR EACH ROW EXECUTE FUNCTION local_hpi.immutable_export();
