import "../config.js";
import pg from "pg";
const role = process.env.RUNTIME_DB_ROLE || "simonaka_app";
if (!process.env.MIGRATION_DATABASE_URL)
  throw new Error(
    "MIGRATION_DATABASE_URL wajib untuk operator pemberian hak akses.",
  );
if (!/^[a-z_][a-z0-9_]{0,62}$/.test(role))
  throw new Error("Nama role database tidak valid.");
const db = new pg.Client({
  connectionString: process.env.MIGRATION_DATABASE_URL,
});
await db.connect();
try {
  await db.query(`REVOKE ALL ON SCHEMA app FROM PUBLIC; GRANT USAGE ON SCHEMA app TO ${role};
    GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA app TO ${role};
    GRANT USAGE,SELECT ON ALL SEQUENCES IN SCHEMA app TO ${role};
    REVOKE UPDATE,DELETE,TRUNCATE ON app.audit_logs FROM ${role};
    REVOKE ALL ON app.migrations FROM ${role}; GRANT SELECT ON app.migrations TO ${role};
    GRANT EXECUTE ON FUNCTION app.clean_operational_data() TO ${role};`);
  console.log(
    "Hak akses runtime diperbarui. Role login harus dibuat oleh operator dengan password dari secret manager.",
  );
} finally {
  await db.end();
}
