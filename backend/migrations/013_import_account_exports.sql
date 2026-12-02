CREATE TABLE app.import_account_exports (
  batch_id uuid PRIMARY KEY REFERENCES app.import_batches(id) ON DELETE CASCADE,
  encrypted_xlsx bytea NOT NULL,
  expires_at timestamptz NOT NULL DEFAULT clock_timestamp() + interval '24 hours'
);
CREATE INDEX import_account_exports_expiry_idx ON app.import_account_exports(expires_at);
