import "../config.js";
import { readFile, readdir } from "node:fs/promises";
import pg from "pg";
const db = new pg.Client({
  connectionString:
    process.env.MIGRATION_DATABASE_URL || process.env.DATABASE_URL,
});
await db.connect();
try {
  await db.query("SELECT pg_advisory_lock(482019)");
  await db.query(
    "CREATE SCHEMA IF NOT EXISTS app; CREATE TABLE IF NOT EXISTS app.migrations(name text PRIMARY KEY, applied_at timestamptz DEFAULT now())",
  );
  for (const name of (
    await readdir(new URL("../../migrations/", import.meta.url))
  )
    .filter((n) => n.endsWith(".sql"))
    .sort()) {
    if (
      (await db.query("SELECT 1 FROM app.migrations WHERE name=$1", [name]))
        .rowCount
    )
      continue;
    await db.query("BEGIN");
    try {
      await db.query(
        await readFile(
          new URL(`../../migrations/${name}`, import.meta.url),
          "utf8",
        ),
      );
      await db.query("INSERT INTO app.migrations(name) VALUES($1)", [name]);
      await db.query("COMMIT");
      console.log(`Migrasi selesai: ${name}`);
    } catch (e) {
      await db.query("ROLLBACK");
      throw e;
    }
  }
} finally {
  await db.end();
}
