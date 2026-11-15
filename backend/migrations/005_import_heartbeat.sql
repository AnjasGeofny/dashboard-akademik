SET search_path TO app, public;
ALTER TABLE import_batches ADD COLUMN heartbeat_at timestamptz NOT NULL DEFAULT now();
