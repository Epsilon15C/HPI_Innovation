CREATE TABLE IF NOT EXISTS local_hpi.inspection_views (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),request_key uuid NOT NULL UNIQUE,
 report_id text NOT NULL REFERENCES local_hpi.saved_evaluations(id),revision integer NOT NULL CHECK(revision>0),
 label text NOT NULL CHECK(length(label) BETWEEN 1 AND 80),purpose text NOT NULL CHECK(purpose IN ('view','photo')),
 payload jsonb NOT NULL CHECK(jsonb_typeof(payload)='object' AND pg_column_size(payload)<=16384),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS inspection_views_report ON local_hpi.inspection_views(report_id,revision,created_at DESC);
