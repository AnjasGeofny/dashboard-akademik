import { createStudentAccount } from "../auth/student-account.js";
import { workbookTemplate, processWorkbook } from "./workbook.js";
import { Router } from "express";
import multer from "multer";
import { Worker } from "node:worker_threads";
import ExcelJS from "exceljs";
import Papa from "papaparse";
import { templates, safeCell, academicSheets, downloadableKinds } from "./templates.js";
import { validateRows, requireTemplate } from "./service.js";
import { transaction, audit } from "../../db/pool.js";
import { management, limit, recentAuth } from "../../middleware/security.js";
import { id, pageQuery } from "../academic/models.js";
import { fail } from "../../errors.js";
import { decryptAccountExport, encryptAccountExport } from "./account-export.js";
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 0 },
}).single("file");
function parse(file, columns, kind) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL("./parse-worker.js", import.meta.url), {
      workerData: {
        buffer: file.buffer,
        name: file.originalname,
        columns,
        kind,
      },
      resourceLimits: { maxOldGenerationSizeMb: 256 },
    });
    const timer = setTimeout(() => {
      worker.terminate();
      reject(new Error("Waktu parsing melebihi 30 detik."));
    }, 30000);
    worker.once("message", (r) => {
      clearTimeout(timer);
      worker.terminate();
      if (r.error) reject(new Error(r.error));
      else resolve(r.rows);
    });
    worker.once("error", (e) => {
      clearTimeout(timer);
      reject(e);
    });
    worker.once("exit", (code) => {
      clearTimeout(timer);
      if (code !== 0) reject(new Error("Parsing berkas dihentikan."));
    });
  });
}
export function importRoutes(db, config) {
  const r = Router();
  r.use(management);
  r.get("/templates", (_req, res) =>
    res.json({
      data: downloadableKinds.map((id) => ({
        id,
        columns: templates[id].columns,
        ...(id === "academic" && { sheets: academicSheets }),
      })),
    }),
  );
  r.get("/templates/:kind", async (req, res) => {
    if (!downloadableKinds.includes(req.params.kind))
      fail(404, "NOT_FOUND", "Template tidak tersedia.");
    const { columns } = templates[req.params.kind];
    if (req.params.kind === "academic") {
      const wb = new ExcelJS.Workbook();
      await workbookTemplate(wb, db, id.parse(req.query.semester_id));
      res.attachment("Template_Akademik.xlsx");
      return res.send(Buffer.from(await wb.xlsx.writeBuffer()));
    }
    if (req.query.format === "xlsx") {
      const wb = new ExcelJS.Workbook(),
        sheet = wb.addWorksheet("Data");
      sheet.addRow(columns);
      sheet.columns.forEach((c) => {
        c.width = 24;
        c.numFmt = "@";
      });
      wb.addWorksheet("Petunjuk").addRows([
        ["Versi template", "1"],
        ["Nilai kosong bukan nol"],
        ["Gunakan kode referensi, jangan nama tampilan"],
        ["Maksimal 10.000 baris, 5 MB"],
      ]);
      wb.getWorksheet("Petunjuk").addRows([
        [
          "Siswa terdaftar",
          "Isi NIS sebagai teks dan tahun lulus empat digit. Biarkan identitas kosong untuk mempertahankan data lama.",
        ],
        [
          "Alumni arsip",
          "Isi juga nama lengkap dan jenis kelamin (L/P). NISN opsional.",
        ],
      ]);
      res.attachment("Template_Alumni.xlsx");
      res.send(Buffer.from(await wb.xlsx.writeBuffer()));
    } else {
      res.attachment(`template_${req.params.kind}_v1.csv`);
      res.type("text/csv");
      res.send("\uFEFF" + Papa.unparse([columns]));
    }
  });
  r.get("/", async (req, res) => {
    const { page, limit } = pageQuery(req.query);
    const { rows } = await db.query(
      "SELECT id,kind,status,result,created_at,expires_at FROM import_batches WHERE user_id=$1 ORDER BY created_at DESC LIMIT $2 OFFSET $3",
      [req.user.id, limit, (page - 1) * limit],
    );
    const total = Number(
      (
        await db.query("SELECT count(*) FROM import_batches WHERE user_id=$1", [
          req.user.id,
        ])
      ).rows[0].count,
    );
    res.json({ data: rows, page, limit, total });
  });
  r.post(
    "/:kind",
    async (req, res, next) => {
      if (!config.allowImports)
        fail(503, "IMPORT_PAUSED", "Impor sedang dinonaktifkan oleh operator.");
      requireTemplate(req.params.kind);
      await limit(db, `upload:${req.user.id}`, config.limits?.upload ?? 5, 600);
      next();
    },
    upload,
    async (req, res) => {
      if (!req.file) fail(400, "FILE_REQUIRED", "Pilih berkas.");
      const batch = await transaction(db, async (c) => {
        await c.query("SELECT pg_advisory_xact_lock(482020)");
        await c.query(
          "UPDATE import_batches SET status='failed' WHERE status='processing' AND heartbeat_at<now()-interval '2 minutes'",
        );
        const {
          rows: [counts],
        } = await c.query(
          "SELECT count(*)::int AS total,count(*) FILTER(WHERE user_id=$1)::int AS mine FROM import_batches WHERE status='processing'",
          [req.user.id],
        );
        if (counts.total >= 2 || counts.mine)
          fail(429, "IMPORT_BUSY", "Tunggu proses impor yang sedang berjalan.");
        return (
          await c.query(
            "INSERT INTO import_batches(user_id,kind,status) VALUES($1,$2,'processing') RETURNING *",
            [req.user.id, req.params.kind],
          )
        ).rows[0];
      });
      const heartbeat = setInterval(() => {
        db.query(
          "UPDATE import_batches SET heartbeat_at=now() WHERE id=$1 AND status='processing'",
          [batch.id],
        ).catch(() => {});
      }, 15000);
      heartbeat.unref();
      try {
        const parsed = await parse(
          req.file,
          templates[batch.kind].columns,
          batch.kind,
        );
        req.file.buffer = null;
        if (!parsed.length)
          fail(400, "EMPTY_IMPORT", "File tidak memiliki baris data.");
        await transaction(db, async (c) => {
          const revision = (
            await c.query(
              "SELECT revision FROM data_revision WHERE id=1 FOR SHARE",
            )
          ).rows[0].revision;
          const workbook = ["academic", "alumni"].includes(batch.kind);
          const rows = workbook
            ? await processWorkbook(c, batch.kind, parsed)
            : await validateRows(c, batch.kind, parsed);
          const summary = { new: 0, updated: 0, unchanged: 0, error: 0 };
          if (batch.kind === "academic") {
            summary.period =
              parsed[0].data.semester + " " + parsed[0].data.tahun_ajaran;
            summary.subjectCounts = Object.create(null);
            for (const { data } of rows)
              if (data.sheet === "Nilai Rapor")
                summary.subjectCounts[data.nis] =
                  (summary.subjectCounts[data.nis] || 0) + 1;
          }
          for (const row of rows) {
            summary[row.change]++;
            await c.query(
              "INSERT INTO import_rows(batch_id,row_number,data,errors,change) VALUES($1,$2,$3,$4,$5)",
              [
                batch.id,
                row.row_number,
                row.data,
                JSON.stringify(row.errors),
                row.change,
              ],
            );
          }
          await c.query(
            "UPDATE import_batches SET revision=$1,status=$2,result=$3 WHERE id=$4",
            [revision, summary.error ? "invalid" : "ready", summary, batch.id],
          );
        });
        res.status(201).json({ id: batch.id });
      } catch (e) {
        await db.query(
          "UPDATE import_batches SET status='failed' WHERE id=$1",
          [batch.id],
        );
        if (e.status) throw e;
        fail(
          400,
          "IMPORT_INVALID",
          e.name === "Error" ? e.message : "Berkas tidak dapat diproses.",
        );
      } finally {
        clearInterval(heartbeat);
        if (req.file) req.file.buffer = null;
      }
    },
  );
  r.get("/:id", async (req, res) => {
    const batchId = id.parse(req.params.id),
      { page, limit } = pageQuery(req.query);
    const {
      rows: [batch],
    } = await db.query(
      `SELECT b.*, ($3::boolean AND EXISTS (
        SELECT 1 FROM import_account_exports WHERE batch_id=b.id
      )) AS account_export_available FROM import_batches b WHERE b.id=$1 AND b.user_id=$2`,
      [batchId, req.user.id, Boolean(config.importAccountsKey)],
    );
    if (!batch) fail(404, "NOT_FOUND", "Impor tidak ditemukan.");
    const { sheet = "", nis = "", change = "" } = req.query;
    if (typeof nis !== "string" || nis.length > 100 ||
        (sheet !== "" && (batch.kind !== "academic" || !Object.hasOwn(academicSheets, sheet))) ||
        !["", "auto", "new", "updated", "unchanged", "error"].includes(change))
      fail(400, "FILTER", "Filter pratinjau tidak valid.");
    const status = change === "auto" ? (batch.status === "invalid" ? "error" : "") : change;
    const filter = `batch_id=$1 AND ($2='' OR data->>'sheet'=$2)
      AND ($3='' OR strpos(data->>'nis',$3)>0) AND ($4='' OR change=$4)`;
    const args = [batchId, sheet, nis.trim(), status];
    const { rows: [summary] } = await db.query(
      `SELECT count(*) FILTER (WHERE ${filter})::int AS total,
        count(DISTINCT nullif(data->>'nis',''))::int AS students,
        count(*) FILTER (WHERE data->>'sheet'='Siswa dan Kelas')::int AS roster,
        count(*) FILTER (WHERE data->>'sheet'='Nilai Rapor')::int AS grades,
        count(*) FILTER (WHERE data->>'sheet'='Kehadiran Semester')::int AS attendance
       FROM import_rows WHERE batch_id=$1`, args);
    const { rows } = await db.query(
      `SELECT row_number,data,errors,change FROM import_rows WHERE ${filter} ORDER BY row_number LIMIT $5 OFFSET $6`,
      [...args, limit, (page - 1) * limit],
    );
    res.json({ batch, columns: sheet ? academicSheets[sheet] : templates[batch.kind].columns, data: rows, page, limit, summary, status });
  });
  r.delete("/:id", async (req, res) => {
    const batchId = id.parse(req.params.id);
    await transaction(db, async (c) => {
      const { rows: [batch] } = await c.query(
        "SELECT kind,status FROM import_batches WHERE id=$1 AND user_id=$2 FOR UPDATE",
        [batchId, req.user.id],
      );
      if (!batch) fail(404, "NOT_FOUND", "Riwayat impor tidak ditemukan.");
      if (batch.status === "processing")
        fail(409, "IMPORT_BUSY", "Tunggu hingga impor selesai diproses sebelum menghapus riwayat.");
      await c.query("DELETE FROM import_batches WHERE id=$1", [batchId]);
      await audit(c, req.user.id, "import_history_deleted", "import_batches", batchId, batch);
    });
    res.json({ message: "Riwayat impor dihapus." });
  });
  r.get("/:id/errors", async (req, res) => {
    const batchId = id.parse(req.params.id);
    const { rows } = await db.query(
      `SELECT r.row_number,r.errors,r.data FROM import_rows r JOIN import_batches b ON b.id=r.batch_id WHERE b.id=$1 AND b.user_id=$2 AND r.change='error' ORDER BY row_number`,
      [batchId, req.user.id],
    );
    res.attachment("kesalahan_impor.csv");
    res.type("text/csv");
    res.send(
      "\uFEFF" +
        Papa.unparse([
          ["sheet", "baris", "kesalahan"],
          ...rows.map((r) => [
            r.data.sheet || "Data",
            r.data.baris || r.row_number,
            safeCell(r.errors.map((e) => e.message).join("; ")),
          ]),
        ]),
    );
  });
  r.post("/:id/accounts", recentAuth, async (req, res) => {
    const batchId = id.parse(req.params.id);
    const { rows: [file] } = await db.query(
      `SELECT e.encrypted_xlsx FROM import_account_exports e
       JOIN import_batches b ON b.id=e.batch_id
       WHERE e.batch_id=$1 AND b.user_id=$2 AND b.status='committed'`,
      [batchId, req.user.id],
    );
    if (!file || !config.importAccountsKey)
      fail(404, "EXPORT_UNAVAILABLE", "File akun tidak tersedia.");
    let accountFile;
    try {
      accountFile = decryptAccountExport(config.importAccountsKey, batchId, file.encrypted_xlsx);
    } catch {
      fail(410, "EXPORT_UNAVAILABLE", "File akun sudah tidak bisa dibuka.");
    }
    await audit(db, req.user.id, "import_accounts_downloaded", "import_batches", batchId, null, true);
    res.json({ accounts_xlsx: accountFile.toString("base64") });
  });
  r.post("/:id/commit", async (req, res) => {
    if (!config.allowImports)
      fail(503, "IMPORT_PAUSED", "Impor sedang dinonaktifkan.");
    const batchId = id.parse(req.params.id),
      key = id.parse(req.get("idempotency-key"));
    const result = await transaction(db, async (c) => {
      const revision = (
        await c.query(
          "SELECT revision FROM data_revision WHERE id=1 FOR UPDATE",
        )
      ).rows[0].revision;
      const {
        rows: [batch],
      } = await c.query(
        "SELECT * FROM import_batches WHERE id=$1 AND user_id=$2 FOR UPDATE",
        [batchId, req.user.id],
      );
      if (!batch) fail(404, "NOT_FOUND", "Impor tidak ditemukan.");
      if (batch.status === "committed") {
        if (batch.commit_key !== key)
          fail(409, "ALREADY_COMMITTED", "Impor sudah disimpan.");
        return { summary: batch.result };
      }
      if (batch.status !== "ready" || new Date(batch.expires_at) < new Date())
        fail(
          409,
          "IMPORT_NOT_READY",
          "Impor belum valid atau sudah kedaluwarsa.",
        );
      if (batch.revision !== revision)
        fail(
          409,
          "IMPORT_STALE",
          "Data telah berubah. Unggah ulang untuk pratinjau terbaru.",
        );
      const input = (
        await c.query(
          "SELECT row_number,data FROM import_rows WHERE batch_id=$1 ORDER BY row_number",
          [batch.id],
        )
      ).rows;
      const accounts = [];
      const issued = new Set();
      if (["academic", "alumni"].includes(batch.kind)) {
        await processWorkbook(c, batch.kind, input, {
          actor: req.user.id,
          batch: batch.id,
          accounts,
          issued,
        });
      } else {
        const rows = await validateRows(c, batch.kind, input);
        if (rows.some((r) => r.errors.length))
          fail(409, "IMPORT_STALE", "Validasi berubah. Unggah ulang berkas.");
        const { table, keys } = templates[batch.kind];
        for (const row of rows) {
          if (row.change === "unchanged") continue;
          const fields = Object.keys(row.resolved),
            update = fields.filter((k) => !keys.includes(k));
          const {
            rows: [saved],
          } = await c.query(
            `INSERT INTO ${table}(${fields.join(",")}) VALUES(${fields.map((_, i) => `$${i + 1}`).join(",")}) ON CONFLICT(${keys.join(",")}) DO UPDATE SET ${update.length ? update.map((k) => `${k}=excluded.${k}`).join(",") : `${keys[0]}=excluded.${keys[0]}`} RETURNING id`,
            Object.values(row.resolved),
          );
          if (
            batch.kind === "students" &&
            !row.before &&
            row.resolved.status === "active"
          )
            accounts.push(
              await createStudentAccount(
                c,
                { ...row.resolved, id: saved.id },
                req.user.id,
                issued,
              ),
            );
          await audit(c, req.user.id, "import_row", table, saved.id, {
            before: row.before,
            after: row.resolved,
            batch_id: batch.id,
          });
        }
      }
      let accountFile;
      if (accounts.length) {
        const workbook = new ExcelJS.Workbook();
        const sheet = workbook.addWorksheet("Akun siswa baru");
        sheet.addRow(["NIS (username)", "Nama siswa", "Kata sandi awal"]);
        for (const account of accounts)
          sheet.addRow([account.nis, account.name, account.password]);
        sheet.columns.forEach((column) => {
          column.width = 28;
          column.numFmt = "@";
        });
        const bytes = Buffer.from(await workbook.xlsx.writeBuffer());
        accountFile = bytes.toString("base64");
        if (config.importAccountsKey) {
          await c.query(
            "INSERT INTO import_account_exports(batch_id,encrypted_xlsx) VALUES ($1,$2)",
            [batch.id, encryptAccountExport(config.importAccountsKey, batch.id, bytes)],
          );
        }
        batch.result.accounts_created = accounts.length;
      }
      await c.query("UPDATE data_revision SET revision=revision+1 WHERE id=1");
      await c.query(
        "UPDATE import_batches SET status='committed',commit_key=$1,result=$3 WHERE id=$2",
        [key, batch.id, batch.result],
      );
      await audit(
        c,
        req.user.id,
        "import_committed",
        "import_batches",
        batch.id,
        batch.result,
      );
      return { summary: batch.result, accountFile };
    });
    res.json({
      message: "Impor berhasil disimpan.",
      result: result.summary,
      accounts_xlsx: result.accountFile,
    });
  });
  return r;
}
