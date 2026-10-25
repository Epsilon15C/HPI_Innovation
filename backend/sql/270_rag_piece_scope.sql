BEGIN;
SELECT pg_advisory_xact_lock(hashtextextended('hpi-rag-piece-scope-migration-v1',0));
CREATE TABLE IF NOT EXISTS local_hpi.rag_piece_scope_configs (
 version bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 active boolean NOT NULL DEFAULT false, data jsonb NOT NULL CHECK(jsonb_typeof(data)='object'),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS one_rag_piece_scope_active ON local_hpi.rag_piece_scope_configs(active) WHERE active;
INSERT INTO local_hpi.rag_piece_scope_configs(active,data)
SELECT true,'{"schemaVersion": 1, "families": [{"id": "camisa", "role": "structural", "aliases": ["camisa", "cilindro", "tubo"]}, {"id": "vastago", "role": "structural", "aliases": ["vástago"]}, {"id": "tapa", "role": "structural", "aliases": ["tapa"]}, {"id": "piston", "role": "structural", "aliases": ["pistón", "émbolo"]}, {"id": "cuerpo_intermedio", "role": "structural", "aliases": ["cuerpo intermedio"]}, {"id": "accesorios", "role": "accessory", "aliases": ["elementos sellantes", "sello", "kit de sellos", "seal kit", "accesorio", "perno", "arandela", "bushing", "limpiador"]}]}'::jsonb WHERE NOT EXISTS(SELECT 1 FROM local_hpi.rag_piece_scope_configs);
CREATE OR REPLACE FUNCTION local_hpi.immutable_rag_piece_scope_config() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN IF TG_OP='DELETE' OR (to_jsonb(NEW)-'active') IS DISTINCT FROM (to_jsonb(OLD)-'active') THEN RAISE EXCEPTION 'Crear una nueva versión del vocabulario de piezas'; END IF; RETURN NEW; END $$;
DROP TRIGGER IF EXISTS rag_piece_scope_configs_immutable ON local_hpi.rag_piece_scope_configs;
CREATE TRIGGER rag_piece_scope_configs_immutable BEFORE UPDATE OR DELETE ON local_hpi.rag_piece_scope_configs FOR EACH ROW EXECUTE FUNCTION local_hpi.immutable_rag_piece_scope_config();
COMMIT;
