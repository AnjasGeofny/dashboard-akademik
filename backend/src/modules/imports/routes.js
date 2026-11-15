import { Router } from "express";
import multer from "multer";
import { Worker } from "node:worker_threads";
import ExcelJS from "exceljs";
import Papa from "papaparse";
import { templates, safeCell } from "./templates.js";
import { validateRows, requireTemplate } from "./service.js";
import { transaction, audit } from "../../db/pool.js";
import { management, limit } from "../../middleware/security.js";
import { id, pageQuery } from "../academic/models.js";
import { fail } from "../../errors.js";
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 0 },
}).single("file");
function parse(file, columns) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL("./parse-worker.js", import.meta.url), {
      workerData: { buffer: file.buffer, name: file.originalname, columns },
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
      data: Object.entries(templates).map(([id, t]) => ({
        id,
        columns: t.columns,
      })),
    }),
  );
  r.get("/templates/:kind", async (req, res) => {
    const { columns } = requireTemplate(req.params.kind);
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
      const refs = wb.addWorksheet("Referensi");
      refs.addRow(["jenis", "kode", "keterangan"]);
      for (const [table, sql] of [
        ["tahun", "SELECT name AS code,name FROM academic_years"],
        ["mapel", "SELECT code,name FROM subjects WHERE active"],
        [
          "kelas",
          "SELECT c.code,y.name||' / '||c.name AS name FROM classes c JOIN academic_years y ON y.id=c.academic_year_id WHERE c.active",
        ],
      ]) {
        for (const row of (await db.query(sql)).rows)
          refs.addRow([table, row.code, row.name]);
      }
      res.attachment(`template_${req.params.kind}_v1.xlsx`);
      res.type(
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      );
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
    const total = Number((await db.query("SELECT count(*) FROM import_batches WHERE user_id=$1",[req.user.id])).rows[0].count);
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
        const parsed = await parse(req.file, templates[batch.kind].columns);
        req.file.buffer = null;
        if (!parsed.length)
          fail(400, "EMPTY_IMPORT", "File tidak memiliki baris data.");
        await transaction(db, async (c) => {
          const revision = (
            await c.query(
              "SELECT revision FROM data_revision WHERE id=1 FOR SHARE",
            )
          ).rows[0].revision;
          const rows = await validateRows(c, batch.kind, parsed);
          const summary = { new: 0, updated: 0, unchanged: 0, error: 0 };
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
      "SELECT * FROM import_batches WHERE id=$1 AND user_id=$2",
      [batchId, req.user.id],
    );
    if (!batch) fail(404, "NOT_FOUND", "Impor tidak ditemukan.");
    const { rows } = await db.query(
      "SELECT row_number,data,errors,change FROM import_rows WHERE batch_id=$1 ORDER BY row_number LIMIT $2 OFFSET $3",
      [batchId, limit, (page - 1) * limit],
    );
    res.json({ batch, data: rows, page, limit });
  });
  r.get("/:id/errors", async (req, res) => {
    const batchId = id.parse(req.params.id);
    const { rows } = await db.query(
      `SELECT r.row_number,r.errors FROM import_rows r JOIN import_batches b ON b.id=r.batch_id WHERE b.id=$1 AND b.user_id=$2 AND r.change='error' ORDER BY row_number`,
      [batchId, req.user.id],
    );
    res.attachment("kesalahan_impor.csv");
    res.type("text/csv");
    res.send(
      "\uFEFF" +
        Papa.unparse([
          ["baris", "kesalahan"],
          ...rows.map((r) => [
            r.row_number,
            safeCell(r.errors.map((e) => e.message).join("; ")),
          ]),
        ]),
    );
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
        return batch.result;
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
      const rows = await validateRows(
        c,
        batch.kind,
        (
          await c.query(
            "SELECT row_number,data FROM import_rows WHERE batch_id=$1 ORDER BY row_number",
            [batch.id],
          )
        ).rows,
      );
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
        await audit(c, req.user.id, "import_row", table, saved.id, {
          before: row.before,
          after: row.resolved,
          batch_id: batch.id,
        });
      }
      await c.query("UPDATE data_revision SET revision=revision+1 WHERE id=1");
      await c.query(
        "UPDATE import_batches SET status='committed',commit_key=$1 WHERE id=$2",
        [key, batch.id],
      );
      await audit(
        c,
        req.user.id,
        "import_committed",
        "import_batches",
        batch.id,
        batch.result,
      );
      return batch.result;
    });
    res.json({ message: "Impor berhasil disimpan.", result });
  });
  return r;
}
