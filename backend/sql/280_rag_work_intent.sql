BEGIN;
SELECT pg_advisory_xact_lock(hashtextextended('hpi-rag-piece-scope-migration-v1',0));
CREATE TABLE IF NOT EXISTS local_hpi.rag_work_intent_configs (
 version bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 active boolean NOT NULL DEFAULT false, data jsonb NOT NULL CHECK(jsonb_typeof(data)='object'),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS one_rag_work_intent_active ON local_hpi.rag_work_intent_configs(active) WHERE active;
INSERT INTO local_hpi.rag_work_intent_configs(active,data)
SELECT true,'{"schemaVersion": 1, "actions": [{"id": "pulido", "role": "main", "aliases": ["pulido", "pulir", "pulida"]}, {"id": "fabricacion", "role": "main", "aliases": ["fabricación", "fabricar"]}, {"id": "maquinado", "role": "main", "aliases": ["maquinado", "maquinar"]}, {"id": "rectificado", "role": "main", "aliases": ["rectificado", "rectificar"]}, {"id": "recuperacion", "role": "main", "aliases": ["recuperación", "recuperar"]}, {"id": "brunido", "role": "main", "aliases": ["bruñido", "bruñir"]}, {"id": "cromado", "role": "main", "aliases": ["cromado", "cromar"]}, {"id": "soldadura", "role": "main", "aliases": ["soldadura", "soldar"]}, {"id": "cambio", "role": "main", "aliases": ["cambio", "cambiar", "reemplazo", "reemplazar", "sustitución", "sustituir", "renovar"]}, {"id": "limpieza", "role": "auxiliary", "aliases": ["limpieza", "limpiar"]}], "reviewTerms": ["no", "sin", "si", "según", "en caso", "de ser necesario", "evitar", "excepto"]}'::jsonb WHERE NOT EXISTS(SELECT 1 FROM local_hpi.rag_work_intent_configs);
CREATE OR REPLACE FUNCTION local_hpi.immutable_rag_work_intent_config() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN IF TG_OP='DELETE' OR (to_jsonb(NEW)-'active') IS DISTINCT FROM (to_jsonb(OLD)-'active') THEN RAISE EXCEPTION 'Crear una nueva versión del vocabulario de trabajos'; END IF; RETURN NEW; END $$;
DROP TRIGGER IF EXISTS rag_work_intent_configs_immutable ON local_hpi.rag_work_intent_configs;
CREATE TRIGGER rag_work_intent_configs_immutable BEFORE UPDATE OR DELETE ON local_hpi.rag_work_intent_configs FOR EACH ROW EXECUTE FUNCTION local_hpi.immutable_rag_work_intent_config();
COMMIT;
