ALTER TABLE app.import_batches
  ALTER COLUMN user_id DROP NOT NULL,
  DROP CONSTRAINT import_batches_user_id_fkey;
ALTER TABLE app.import_batches ADD CONSTRAINT import_batches_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES app.users(id) ON DELETE SET NULL;
