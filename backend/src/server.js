import { getConfig } from "./config.js";
import { createPool } from "./db/pool.js";
import { createApp } from "./app.js";
import { removeQueuedFiles } from "./modules/academic/deletion.js";
const config = getConfig(),
  db = createPool(config.databaseUrl);
await db.query("SELECT 1 FROM app.migrations LIMIT 1");
if (config.production) {
  if (process.env.MIGRATION_DATABASE_URL || process.env.BACKUP_ENCRYPTION_KEY)
    throw new Error(
      "Secret migrasi/backup tidak boleh dipasang pada proses web produksi.",
    );
  const {
    rows: [role],
  } = await db.query(
    "SELECT rolsuper,rolbypassrls,has_table_privilege(current_user,'app.audit_logs','DELETE') AS can_delete_audit FROM pg_roles WHERE rolname=current_user",
  );
  if (role.rolsuper || role.rolbypassrls || role.can_delete_audit)
    throw new Error(
      "Database produksi harus menggunakan role runtime dengan hak minimum.",
    );
  await config.storage.check();
}
const cleanup = setInterval(
  () =>
    db
      .query("SELECT app.clean_operational_data()")
      .catch(() => console.error("Pembersihan operasional gagal.")),
  3600000,
);
cleanup.unref();
if (config.storage) {
  let removingFiles = false;
  const removeFiles = async () => {
    if (removingFiles) return;
    removingFiles = true;
    try {
      await removeQueuedFiles(db, config.storage);
    } catch {
      console.error(JSON.stringify({ event: "student_file_cleanup_failed" }));
    } finally {
      removingFiles = false;
    }
  };
  void removeFiles();
  setInterval(removeFiles, 30000).unref();
}
const server = createApp(db, config).listen(config.port, () =>
  console.log(`SIMONAKA berjalan pada port ${config.port}`),
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () => {
    server.close(() => db.end().then(() => process.exit(0)));
    setTimeout(() => process.exit(1), 10000).unref();
  });
