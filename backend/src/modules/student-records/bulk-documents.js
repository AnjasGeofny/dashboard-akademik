import { Router } from "express";
import { randomUUID } from "node:crypto";
import multer from "multer";
import { z } from "zod";
import { management, limit } from "../../middleware/security.js";
import { audit, transaction } from "../../db/pool.js";
import { fail } from "../../errors.js";
import { storage, normalizeFile } from "./files.js";

const types = z.enum(["tka", "diploma"]);
const nisFromName = (name) => /^(\d{1,30})\.pdf$/i.exec(name)?.[1];
export function bulkDocuments(db, config) {
  const router = Router();
  router.use("/document-uploads", management);
  router.post("/document-uploads/:type/preview", async (req, res) => {
    const type = types.parse(req.params.type);
    const names = z
      .array(z.string().min(1).max(255))
      .min(1)
      .max(500)
      .parse(req.body.names);
    const keys = names.map(nisFromName);
    const { rows } = await db.query(
      "SELECT s.nis,s.name,d.xmin::text AS version FROM students s LEFT JOIN document_links d ON d.student_id=s.id AND d.type=$2 WHERE s.nis=ANY($1::text[])",
      [keys.filter(Boolean), type],
    );
    res.json({
      data: names.map((name, i) => {
        const nis = keys[i],
          student = rows.find((r) => r.nis === nis);
        const error = !nis
          ? "Gunakan nama NIS.pdf."
          : keys.indexOf(nis) !== keys.lastIndexOf(nis)
            ? "NIS duplikat."
            : !student
              ? "NIS tidak ditemukan."
              : null;
        return {
          name,
          nis,
          student: student?.name,
          version: student?.version || "baru",
          error,
        };
      }),
    });
  });
  router.post(
    "/document-uploads/:type",
    async (req, _res, next) => {
      types.parse(req.params.type);
      await limit(db, "document-upload:" + req.user.id, 500, 600);
      next();
    },
    multer({
      storage: multer.memoryStorage(),
      limits: { fileSize: 1048576, files: 1, fields: 1 },
    }).single("file"),
    async (req, res) => {
      const type = req.params.type,
        file = req.file,
        nis = nisFromName(file?.originalname || "");
      if (!nis) fail(400, "FILE_NAME", "Gunakan nama NIS.pdf.");
      const version = z
        .string()
        .regex(/^(baru|\d+)$/)
        .parse(req.body.version);
      const student = (
        await db.query("SELECT id FROM students WHERE nis=$1", [nis])
      ).rows[0];
      if (!student) fail(404, "NOT_FOUND", "Siswa tidak ditemukan.");
      const pdf = await normalizeFile(file);
      const fileId = randomUUID(),
        path = student.id + "/" + fileId + ".pdf",
        bucket = "object/" + encodeURIComponent(config.bucket);
      await storage(config, bucket + "/" + path, {
        method: "POST",
        headers: { "Content-Type": pdf.mime },
        body: pdf.buffer,
      });
      try {
        await transaction(db, async (c) => {
          await c.query(
            "SELECT revision FROM data_revision WHERE id=1 FOR UPDATE",
          );
          const old = (
            await c.query(
              "SELECT *,xmin::text AS version FROM document_links WHERE student_id=$1 AND type=$2 FOR UPDATE",
              [student.id, type],
            )
          ).rows[0];
          if ((old?.version || "baru") !== version)
            fail(409, "STALE", "Dokumen berubah. Periksa kembali pratinjau.");
          await c.query(
            "INSERT INTO files(id,student_id,object_path,name,mime,size) VALUES($1,$2,$3,$4,$5,$6)",
            [
              fileId,
              student.id,
              path,
              file.originalname,
              pdf.mime,
              pdf.buffer.length,
            ],
          );
          const saved = (
            await c.query(
              "INSERT INTO document_links(student_id,type,file_id) VALUES($1,$2,$3) ON CONFLICT(student_id,type) DO UPDATE SET file_id=excluded.file_id,url=NULL RETURNING *",
              [student.id, type, fileId],
            )
          ).rows[0];
          if (old?.file_id)
            await c.query(
              "UPDATE files SET deleted_at=now() WHERE id=$1 AND NOT EXISTS(SELECT 1 FROM achievements WHERE file_id=$1) AND NOT EXISTS(SELECT 1 FROM document_links WHERE file_id=$1)",
              [old.file_id],
            );
          await audit(
            c,
            req.user.id,
            "document_uploaded",
            "document_links",
            saved.id,
            { before: old, after: saved },
          );
          await c.query(
            "UPDATE data_revision SET revision=revision+1 WHERE id=1",
          );
        });
      } catch (e) {
        await storage(config, bucket, {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prefixes: [path] }),
        }).catch(() => {});
        throw e;
      }
      res.status(201).json({ id: fileId });
    },
  );
  return router;
}
