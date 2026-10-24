SET timezone='America/Lima';
CREATE TEMP TABLE backup_fingerprints(name text PRIMARY KEY,row_count bigint,fingerprint text);
DO $checks$
DECLARE t record; amount bigint; checksum text;
BEGIN
 FOR t IN SELECT table_schema,table_name FROM information_schema.tables WHERE table_type='BASE TABLE' AND table_schema NOT LIKE 'pg_%' AND table_schema<>'information_schema' ORDER BY table_schema,table_name LOOP
  EXECUTE format('SELECT count(*),md5(coalesce(string_agg(rowhash, '''' ORDER BY rowhash), '''')) FROM (SELECT md5(row_to_json(r)::text) AS rowhash FROM %I.%I r) q',t.table_schema,t.table_name) INTO amount,checksum;
  INSERT INTO backup_fingerprints VALUES(t.table_schema||'.'||t.table_name,amount,checksum);
 END LOOP;
END $checks$;
SELECT jsonb_build_object('tables',(SELECT coalesce(jsonb_object_agg(name,jsonb_build_object('rows',row_count,'fingerprint',fingerprint) ORDER BY name),'{}'::jsonb) FROM backup_fingerprints),'sequences',(SELECT coalesce(jsonb_object_agg(schemaname||'.'||sequencename,last_value ORDER BY schemaname,sequencename),'{}'::jsonb) FROM pg_sequences WHERE schemaname NOT LIKE 'pg_%' AND schemaname<>'information_schema'));
