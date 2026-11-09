-- New actions only: do not backfill old reports or treat them as approved examples.
CREATE TABLE IF NOT EXISTS local_hpi.report_learning_samples (
 report_id text NOT NULL, revision integer NOT NULL, schema_version integer NOT NULL DEFAULT 1,
 document_code text NOT NULL, ot text NOT NULL, ev text NOT NULL, customer_name text NOT NULL,
 source_sha256 text NOT NULL, source_saved_at timestamptz NOT NULL,
 editing_status text NOT NULL, reported_status text,
 values_json jsonb NOT NULL CHECK(jsonb_typeof(values_json)='object'),
 review_status text NOT NULL DEFAULT 'pendiente_revision' CHECK(review_status='pendiente_revision'),
 training_eligible boolean NOT NULL DEFAULT false CHECK(NOT training_eligible),
 recorded_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(report_id,revision),
 FOREIGN KEY(report_id,revision) REFERENCES local_hpi.saved_evaluation_versions(id,revision)
);
CREATE INDEX IF NOT EXISTS learning_samples_ot ON local_hpi.report_learning_samples(ot,recorded_at DESC);
CREATE INDEX IF NOT EXISTS learning_samples_values ON local_hpi.report_learning_samples USING gin(values_json);
CREATE UNIQUE INDEX IF NOT EXISTS report_files_learning_identity ON local_hpi.report_files(id,report_id,revision);
CREATE TABLE IF NOT EXISTS local_hpi.report_learning_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), report_id text NOT NULL, revision integer NOT NULL,
 kind text NOT NULL CHECK(kind IN ('guardado','finalizado','reabierto','emision_reportada','archivo_generado')),
 file_id uuid, created_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(report_id,revision) REFERENCES local_hpi.report_learning_samples(report_id,revision),
 FOREIGN KEY(file_id,report_id,revision) REFERENCES local_hpi.report_files(id,report_id,revision),
 CHECK((kind='archivo_generado')=(file_id IS NOT NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS learning_version_event_unique ON local_hpi.report_learning_events(report_id,revision,kind) WHERE file_id IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS learning_file_event_unique ON local_hpi.report_learning_events(file_id) WHERE file_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS learning_events_sample ON local_hpi.report_learning_events(report_id,revision,created_at);

-- Keep exact values and structure; inline images point back to the immutable source version.
CREATE OR REPLACE FUNCTION local_hpi.learning_values(value jsonb,path text[] DEFAULT ARRAY[]::text[]) RETURNS jsonb LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE result jsonb;
BEGIN
 IF jsonb_typeof(value)='object' THEN
  SELECT coalesce(jsonb_object_agg(e.key,local_hpi.learning_values(e.value,path||e.key)),'{}'::jsonb) INTO result FROM jsonb_each(value) e;
  RETURN result;
 ELSIF jsonb_typeof(value)='array' THEN
  SELECT coalesce(jsonb_agg(local_hpi.learning_values(e.value,path||(e.ordinality-1)::text) ORDER BY e.ordinality),'[]'::jsonb) INTO result FROM jsonb_array_elements(value) WITH ORDINALITY e(value,ordinality);
  RETURN result;
 ELSIF jsonb_typeof(value)='string' AND value #>> '{}' LIKE 'data:image/%' THEN
  RETURN jsonb_build_object('storage','saved_evaluation_versions','sourcePath',to_jsonb(path),'dataUrlSha256',encode(sha256(convert_to(value #>> '{}','UTF8')),'hex'));
 END IF;
 RETURN value;
END $$;

CREATE OR REPLACE FUNCTION local_hpi.capture_learning_sample(report_key text,version_number integer) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
 INSERT INTO local_hpi.report_learning_samples(report_id,revision,document_code,ot,ev,customer_name,source_sha256,source_saved_at,editing_status,reported_status,values_json)
 SELECT v.id,v.revision,r.document_code,v.content->>'ot',COALESCE(v.content->>'ev',r.document_code,''),v.content->>'cliente',v.sha256,v.saved_at,v.editing_status,v.content->>'estado',local_hpi.learning_values(v.content)
 FROM local_hpi.saved_evaluation_versions v JOIN local_hpi.saved_evaluations r ON r.id=v.id
 WHERE v.id=report_key AND v.revision=version_number
 ON CONFLICT(report_id,revision) DO NOTHING;
END $$;

CREATE OR REPLACE FUNCTION local_hpi.learning_version_inserted() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE event_kind text;
BEGIN
 PERFORM local_hpi.capture_learning_sample(NEW.id,NEW.revision);
 IF NEW.editing_status='finalizado' THEN event_kind='finalizado';
 ELSIF EXISTS(SELECT 1 FROM local_hpi.saved_evaluation_versions WHERE id=NEW.id AND revision=NEW.revision-1 AND editing_status='finalizado') THEN event_kind='reabierto';
 ELSIF NEW.content->>'estado'='Emitida' AND NOT EXISTS(SELECT 1 FROM local_hpi.saved_evaluation_versions WHERE id=NEW.id AND revision=NEW.revision-1 AND content->>'estado'='Emitida') THEN event_kind='emision_reportada';
 ELSE event_kind='guardado'; END IF;
 INSERT INTO local_hpi.report_learning_events(report_id,revision,kind) VALUES(NEW.id,NEW.revision,event_kind) ON CONFLICT DO NOTHING;
 RETURN NEW;
END $$;
CREATE OR REPLACE FUNCTION local_hpi.capture_learning_file(file_key uuid) RETURNS void LANGUAGE plpgsql AS $$
DECLARE archive record;
BEGIN
 SELECT report_id,revision INTO STRICT archive FROM local_hpi.report_files WHERE id=file_key;
 PERFORM local_hpi.capture_learning_sample(archive.report_id,archive.revision);
 INSERT INTO local_hpi.report_learning_events(report_id,revision,kind,file_id) VALUES(archive.report_id,archive.revision,'archivo_generado',file_key) ON CONFLICT DO NOTHING;
END $$;
CREATE OR REPLACE FUNCTION local_hpi.learning_file_inserted() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 PERFORM local_hpi.capture_learning_file(NEW.id);
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS learning_capture_version ON local_hpi.saved_evaluation_versions;
CREATE TRIGGER learning_capture_version AFTER INSERT ON local_hpi.saved_evaluation_versions FOR EACH ROW EXECUTE FUNCTION local_hpi.learning_version_inserted();
DROP TRIGGER IF EXISTS learning_capture_file ON local_hpi.report_files;
CREATE TRIGGER learning_capture_file AFTER INSERT ON local_hpi.report_files FOR EACH ROW EXECUTE FUNCTION local_hpi.learning_file_inserted();

DROP TRIGGER IF EXISTS learning_source_immutable ON local_hpi.saved_evaluation_versions;
CREATE TRIGGER learning_source_immutable BEFORE UPDATE OR DELETE ON local_hpi.saved_evaluation_versions FOR EACH ROW EXECUTE FUNCTION local_hpi.immutable_export();
DROP TRIGGER IF EXISTS learning_samples_immutable ON local_hpi.report_learning_samples;
CREATE TRIGGER learning_samples_immutable BEFORE UPDATE OR DELETE ON local_hpi.report_learning_samples FOR EACH ROW EXECUTE FUNCTION local_hpi.immutable_export();
DROP TRIGGER IF EXISTS learning_events_immutable ON local_hpi.report_learning_events;
CREATE TRIGGER learning_events_immutable BEFORE UPDATE OR DELETE ON local_hpi.report_learning_events FOR EACH ROW EXECUTE FUNCTION local_hpi.immutable_export();
