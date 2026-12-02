ALTER TABLE app.audit_logs DROP CONSTRAINT audit_logs_actor_id_fkey;
ALTER TABLE app.audit_logs ADD CONSTRAINT audit_logs_actor_id_fkey
  FOREIGN KEY (actor_id) REFERENCES app.users(id) ON DELETE SET NULL;
CREATE INDEX audit_logs_actor_id_idx ON app.audit_logs (actor_id) WHERE actor_id IS NOT NULL;

CREATE TABLE app.pending_file_deletions (
  object_path text PRIMARY KEY,
  queued_at timestamptz NOT NULL DEFAULT now()
);
