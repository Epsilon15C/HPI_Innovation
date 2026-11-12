CREATE TABLE IF NOT EXISTS local_hpi.component_catalog (
 id uuid PRIMARY KEY,
 number bigint GENERATED ALWAYS AS IDENTITY,
 code text GENERATED ALWAYS AS ('CMP-' || lpad(number::text,GREATEST(6,length(number::text)),'0')) STORED UNIQUE,
 revision integer NOT NULL DEFAULT 1 CHECK(revision>0),
 signature text NOT NULL UNIQUE CHECK(length(trim(signature))>0),
 data jsonb NOT NULL CHECK(jsonb_typeof(data)='object'),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS component_catalog_updated_idx ON local_hpi.component_catalog(updated_at DESC);
