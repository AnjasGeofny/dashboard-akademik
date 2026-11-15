import "../src/config.js";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile, appendFile } from "node:fs/promises";
import { createWriteStream } from "node:fs";
import { compose } from "node:stream";
import { pipeline } from "node:stream/promises";
import { spawn } from "node:child_process";
import path from "node:path";
import { createPool } from "../src/db/pool.js";
import { storage } from "../src/modules/student-records/files.js";
const mode = process.argv[2],
  directory = path.resolve(process.argv[3] || "backups");
const key = Buffer.from(process.env.BACKUP_ENCRYPTION_KEY || "", "base64");
if (key.length !== 32 || !["create", "restore"].includes(mode))
  throw new Error(
    "Gunakan node backend/scripts/backup.js create|restore folder dengan BACKUP_ENCRYPTION_KEY 32 byte base64.",
  );
const config = {
  supabaseUrl:
    mode === "restore"
      ? process.env.RESTORE_SUPABASE_URL
      : process.env.SUPABASE_URL,
  storageKey:
    mode === "restore"
      ? process.env.RESTORE_SUPABASE_SERVICE_KEY
      : process.env.SUPABASE_SERVICE_KEY,
  bucket:
    (mode === "restore"
      ? process.env.RESTORE_STORAGE_BUCKET
      : process.env.STORAGE_BUCKET) || "certificates",
};
function pgEnvironment(connectionString) {
  const url = new URL(connectionString);
  return {
    PGHOST: url.hostname,
    PGPORT: url.port || "5432",
    PGUSER: decodeURIComponent(url.username),
    PGPASSWORD: decodeURIComponent(url.password),
    PGDATABASE: decodeURIComponent(url.pathname.slice(1)),
    PGSSLMODE: url.searchParams.get("sslmode") || "prefer",
  };
}
function seal(buffer) {
  const iv = randomBytes(12),
    c = createCipheriv("aes-256-gcm", key, iv);
  return Buffer.concat([iv, c.update(buffer), c.final(), c.getAuthTag()]);
}
function unseal(buffer) {
  const c = createDecipheriv("aes-256-gcm", key, buffer.subarray(0, 12));
  c.setAuthTag(buffer.subarray(-16));
  return Buffer.concat([c.update(buffer.subarray(12, -16)), c.final()]);
}
async function command(binary, args, env, input, output) {
  const child = spawn(binary, args, {
    env: { ...process.env, ...env },
    windowsHide: true,
    stdio: ["pipe", "pipe", "pipe"],
  });
  let error = "";
  child.stderr.on("data", (b) => {
    error += b.toString();
  });
  const done = new Promise((resolve, reject) => {
    child.on("error", reject);
    child.on("exit", (code) =>
      code === 0
        ? resolve()
        : reject(
            new Error(
              `${binary} gagal (kode ${code}); periksa koneksi dan hak akses.`,
            ),
          ),
    );
  });
  if (input) await pipeline(input, child.stdin);
  else child.stdin.end();
  if (output) await pipeline(child.stdout, output);
  else child.stdout.resume();
  await done;
  return error;
}
if (mode === "create") {
  const destination = path.join(
    directory,
    new Date().toISOString().replaceAll(":", "-"),
  );
  await mkdir(destination, { recursive: true, mode: 0o700 });
  const db = createPool(
    process.env.BACKUP_DATABASE_URL ||
      process.env.MIGRATION_DATABASE_URL ||
      process.env.DATABASE_URL,
  );
  try {
    // Snapshot mencegah metadata sertifikat tertinggal dari dump saat data berubah.
    const snapshot = await db.connect();
    await snapshot.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    await snapshot.query(
      "SET LOCAL idle_in_transaction_session_timeout='10min'",
    );
    try {
      const snapshotId = (
        await snapshot.query("SELECT pg_export_snapshot() AS id")
      ).rows[0].id;
      const objects = (
        await snapshot.query(
          "SELECT id,object_path,mime FROM files WHERE deleted_at IS NULL",
        )
      ).rows;
      const destinationDump = path.join(destination, "database.dump.enc"),
        iv = randomBytes(12),
        cipher = createCipheriv("aes-256-gcm", key, iv);
      const output = createWriteStream(destinationDump, { mode: 0o600 });
      output.write(iv);
      await command(
        process.env.PG_DUMP || "pg_dump",
        [
          "--no-password",
          "--format=custom",
          "--no-owner",
          "--no-acl",
          "--schema=app",
          `--snapshot=${snapshotId}`,
        ],
        pgEnvironment(
          process.env.BACKUP_DATABASE_URL ||
            process.env.MIGRATION_DATABASE_URL ||
            process.env.DATABASE_URL,
        ),
        null,
        compose(cipher, output),
      );
      await appendFile(destinationDump, cipher.getAuthTag());
      for (const object of objects) {
        const response = await storage(
          config,
          `object/authenticated/${encodeURIComponent(config.bucket)}/${object.object_path}`,
        );
        await writeFile(
          path.join(destination, `${object.id}.enc`),
          seal(Buffer.from(await response.arrayBuffer())),
          { mode: 0o600 },
        );
      }
      await writeFile(
        path.join(destination, "manifest.enc"),
        seal(
          Buffer.from(
            JSON.stringify({
              version: 1,
              created_at: new Date().toISOString(),
              objects,
            }),
          ),
        ),
        { mode: 0o600 },
      );
      await snapshot.query("COMMIT");
      console.log(`Backup lengkap: ${destination}`);
    } catch (e) {
      await snapshot.query("ROLLBACK");
      throw e;
    } finally {
      snapshot.release();
    }
  } finally {
    await db.end();
  }
} else {
  if (process.env.ALLOW_RESTORE !== "true" || !process.env.RESTORE_DATABASE_URL)
    throw new Error(
      "RESTORE_DATABASE_URL dan ALLOW_RESTORE=true wajib diisi untuk database tujuan kosong.",
    );
  const db = createPool(process.env.RESTORE_DATABASE_URL);
  try {
    if (
      (
        await db.query(
          "SELECT 1 FROM information_schema.tables WHERE table_schema='app'",
        )
      ).rowCount
    )
      throw new Error(
        "Restore hanya boleh ke database tanpa tabel schema app.",
      );
    const manifest = JSON.parse(
      unseal(await readFile(path.join(directory, "manifest.enc"))),
    );
    if (manifest.version !== 1) throw new Error("Versi backup tidak dikenal.");
    if (manifest.objects.length && (!config.supabaseUrl || !config.storageKey))
      throw new Error(
        "RESTORE_SUPABASE_URL dan RESTORE_SUPABASE_SERVICE_KEY wajib untuk memulihkan objek ke storage tujuan terpisah.",
      );
    // Semua objek diverifikasi sebelum database tujuan diubah.
    for (const object of manifest.objects)
      unseal(await readFile(path.join(directory, `${object.id}.enc`)));
    const { Readable } = await import("node:stream");
    await command(
      process.env.PG_RESTORE || "pg_restore",
      [
        "--no-password",
        "--exit-on-error",
        "--single-transaction",
        "--no-owner",
        "--no-acl",
        "--dbname=" +
          new URL(process.env.RESTORE_DATABASE_URL).pathname.slice(1),
      ],
      pgEnvironment(process.env.RESTORE_DATABASE_URL),
      Readable.from(
        unseal(await readFile(path.join(directory, "database.dump.enc"))),
      ),
    );
    for (const object of manifest.objects)
      await storage(
        config,
        `object/${encodeURIComponent(config.bucket)}/${object.object_path}`,
        {
          method: "POST",
          headers: { "Content-Type": object.mime, "x-upsert": "true" },
          body: unseal(
            await readFile(path.join(directory, `${object.id}.enc`)),
          ),
        },
      );
    await db.query("DELETE FROM sessions; DELETE FROM rate_limits");
    console.log(
      "Restore selesai. Jalankan grant-runtime dan verifikasi jumlah data/objek sebelum mengalihkan aplikasi.",
    );
  } finally {
    await db.end();
  }
}
