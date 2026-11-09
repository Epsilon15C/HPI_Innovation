ALTER TABLE local_hpi.saved_evaluations ADD COLUMN IF NOT EXISTS deleted_at timestamptz;
CREATE INDEX IF NOT EXISTS saved_evaluations_active_idx ON local_hpi.saved_evaluations(saved_at DESC, id) WHERE deleted_at IS NULL;
