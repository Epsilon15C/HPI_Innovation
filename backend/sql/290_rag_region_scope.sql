BEGIN;
SELECT pg_advisory_xact_lock(hashtextextended('hpi-rag-region-context-v1',0));
CREATE TABLE IF NOT EXISTS local_hpi.rag_region_scope_configs (
 version bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 active boolean NOT NULL DEFAULT false, data jsonb NOT NULL CHECK(jsonb_typeof(data)='object'),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS one_rag_region_scope_active ON local_hpi.rag_region_scope_configs(active) WHERE active;
-- Initial context signals from received zone terminology, not mechanically approved rules.
INSERT INTO local_hpi.rag_region_scope_configs(active,data)
 SELECT true,'{"schemaVersion":1,"regions":[{"id":"toma","role":"context","aliases":["toma","puerto"]},{"id":"bocina","role":"context","aliases":["bocina"]},{"id":"rotula","role":"context","aliases":["rótula"]},{"id":"cancamo","role":"context","aliases":["cáncamo"]},{"id":"espiga","role":"context","aliases":["espiga"]},{"id":"rosca","role":"context","aliases":["rosca","agujero roscado"]}]}'::jsonb
 WHERE NOT EXISTS(SELECT 1 FROM local_hpi.rag_region_scope_configs);
CREATE OR REPLACE FUNCTION local_hpi.immutable_rag_region_scope_config() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN IF TG_OP='DELETE' OR (to_jsonb(NEW)-'active') IS DISTINCT FROM (to_jsonb(OLD)-'active') THEN RAISE EXCEPTION 'Crear una nueva versión del vocabulario de zonas'; END IF; RETURN NEW; END $$;
DROP TRIGGER IF EXISTS rag_region_scope_configs_immutable ON local_hpi.rag_region_scope_configs;
CREATE TRIGGER rag_region_scope_configs_immutable BEFORE UPDATE OR DELETE ON local_hpi.rag_region_scope_configs FOR EACH ROW EXECUTE FUNCTION local_hpi.immutable_rag_region_scope_config();
COMMIT;
