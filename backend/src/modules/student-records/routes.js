import { bulkDocuments } from "./bulk-documents.js";
import { Router } from "express";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import multer from "multer";
import { id, text, date, pageQuery } from "../academic/models.js";
import { management, ownStudent, limit } from "../../middleware/security.js";
import { mutate, saveRow } from "../academic/routes.js";
import { audit, transaction } from "../../db/pool.js";
import { fail } from "../../errors.js";
import { driveFileId, normalizeFile, storage } from "./files.js";
import { documentRoster } from "./document-roster.js";
const drive = z
  .string()
  .max(2000)
  .refine((v) => !!driveFileId(v), "Tautan Google Drive tidak valid.");
export const recordSchemas = {
  achievements: z
    .object({
      student_id: id,
      type: z.enum(["academic", "non-academic"]),
      title: text,
      category: text,
      level: z.enum([
        "Sekolah",
        "Kota",
        "Provinsi",
        "Nasional",
        "Internasional",
      ]),
      rank: text,
      organizer: z.string().max(200).default(""),
      date,
      file_id: id.nullable().default(null),
      drive_url: drive.nullable().default(null),
    })
    .strict(),
  "extracurricular-memberships": z
    .object({
      student_id: id,
      extracurricular_id: id,
      academic_year_id: id,
      role: text,
      status: z.enum(["Aktif", "Selesai"]),
    })
    .strict(),
  "document-links": z
    .object({ student_id: id, type: z.enum(["diploma", "tka"]), url: drive })
    .strict(),
};
export function recordRoutes(db, config) {
  const r = Router();
  r.use(documentRoster(db));
  r.use(bulkDocuments(db, config));
  r.get("/achievements/summary", async (req, res) => {
    const student =
      req.user.role === "student"
        ? req.user.student_id
        : id.parse(req.query.student_id);
    if (req.query.student_id) ownStudent(req, id.parse(req.query.student_id));
    const {
      rows: [summary],
    } = await db.query(
      "SELECT count(*)::int AS total,count(*) FILTER(WHERE type='academic')::int AS academic,count(*) FILTER(WHERE type='non-academic')::int AS non_academic FROM achievements WHERE student_id=$1",
      [student],
    );
    const { rows: categories } = await db.query(
      "SELECT type,category,count(*)::int AS total FROM achievements WHERE student_id=$1 GROUP BY type,category",
      [student],
    );
    res.json({ summary, categories });
  });
  for (const [route, schema] of Object.entries(recordSchemas)) {
    const table = route.replaceAll("-", "_");
    r.get(`/${route}`, async (req, res) => {
      const student =
        req.user.role === "student"
          ? req.user.student_id
          : id.parse(req.query.student_id);
      if (req.query.student_id) ownStudent(req, id.parse(req.query.student_id));
      const { page, limit } = pageQuery(req.query);
      const type =
        route === "achievements" && req.query.type
          ? z.enum(["academic", "non-academic"]).parse(req.query.type)
          : null;
      const args = type ? [student, type] : [student];
      let condition = type ? " AND type=$2" : "";
      if (route === "achievements" && req.query.category) {
        args.push(text.parse(req.query.category));
        condition += ` AND category=$${args.length}`;
      }
      const total = Number(
        (
          await db.query(
            `SELECT count(*) FROM ${table} WHERE student_id=$1${condition}`,
            args,
          )
        ).rows[0].count,
      );
      const select =
        route === "extracurricular-memberships"
          ? "SELECT m.*,e.name,y.name AS academic_year FROM extracurricular_memberships m JOIN extracurriculars e ON e.id=m.extracurricular_id JOIN academic_years y ON y.id=m.academic_year_id WHERE m.student_id=$1 ORDER BY y.starts_on DESC,e.name"
          : `SELECT * FROM ${table} WHERE student_id=$1${condition} ORDER BY ${route === "achievements" ? "date DESC," : ""}id`;
      const { rows } = await db.query(
        `${select} LIMIT $${args.length + 1} OFFSET $${args.length + 2}`,
        [...args, limit, (page - 1) * limit],
      );
      res.json({ data: rows, page, limit, total });
    });
    for (const method of ["post", "put"])
      r[method](
        `/${route}${method === "put" ? "/:id" : ""}`,
        management,
        async (req, res) => {
          const data = schema.parse(req.body),
            rowId = req.params.id ? id.parse(req.params.id) : null;
          if (route === "achievements") {
            const categories =
              data.type === "academic"
                ? ["olimpiade", "peringkat", "karya-ilmiah", "lainnya"]
                : ["olahraga", "seni", "organisasi", "keagamaan", "lainnya"];
            if (!categories.includes(data.category))
              fail(
                400,
                "CATEGORY_INVALID",
                "Kategori tidak sesuai jenis prestasi.",
              );
          }
          const row = await mutate(db, req.user.id, table, rowId, async (c) => {
            if (data.file_id) {
              if (data.drive_url)
                fail(400, "CERTIFICATE_SOURCE", "Pilih unggahan atau tautan.");
              if (
                !(
                  await c.query(
                    "SELECT 1 FROM files WHERE id=$1 AND student_id=$2 AND deleted_at IS NULL",
                    [data.file_id, data.student_id],
                  )
                ).rowCount
              )
                fail(400, "FILE_OWNER", "Sertifikat tidak cocok dengan siswa.");
            }
            if (route === "document-links" && rowId) data.file_id = null;
            return saveRow(c, table, data, rowId);
          });
          res.status(rowId ? 200 : 201).json({ data: row });
        },
      );
    r.delete(`/${route}/:id`, management, async (req, res) => {
      const rowId = id.parse(req.params.id);
      await mutate(db, req.user.id, table, rowId, async (c) => {
        const {
          rows: [old],
        } = await c.query(`DELETE FROM ${table} WHERE id=$1 RETURNING *`, [
          rowId,
        ]);
        if (!old) fail(404, "NOT_FOUND", "Catatan tidak ditemukan.");
        if (old.file_id)
          await c.query(
            "UPDATE files SET deleted_at=now() WHERE id=$1 AND NOT EXISTS(SELECT 1 FROM achievements WHERE file_id=$1) AND NOT EXISTS(SELECT 1 FROM document_links WHERE file_id=$1)",
            [old.file_id],
          );
        return null;
      });
      res.json({ message: "Catatan dihapus." });
    });
  }
  r.post(
    "/files/:studentId",
    management,
    async (req, _res, next) => {
      id.parse(req.params.studentId);
      await limit(db, `upload:${req.user.id}`, config.limits?.upload ?? 5, 600);
      next();
    },
    multer({
      storage: multer.memoryStorage(),
      limits: { fileSize: 1048576, files: 1, fields: 0 },
    }).single("file"),
    async (req, res) => {
      const student = id.parse(req.params.studentId);
      if (!req.file) fail(400, "FILE_REQUIRED", "Pilih berkas.");
      if (
        !(await db.query("SELECT 1 FROM students WHERE id=$1", [student]))
          .rowCount
      )
        fail(404, "NOT_FOUND", "Siswa tidak ditemukan.");
      const normalized = await normalizeFile(req.file),
        fileId = randomUUID(),
        path = `${student}/${fileId}.${normalized.extension}`;
      await storage(
        config,
        `object/${encodeURIComponent(config.bucket)}/${path}`,
        {
          method: "POST",
          headers: { "Content-Type": normalized.mime },
          body: normalized.buffer,
        },
      );
      try {
        await transaction(db, async (c) => {
          await c.query(
            "INSERT INTO files(id,student_id,object_path,name,mime,size) VALUES($1,$2,$3,$4,$5,$6)",
            [
              fileId,
              student,
              path,
              req.file.originalname.slice(0, 200),
              normalized.mime,
              normalized.buffer.length,
            ],
          );
          await audit(c, req.user.id, "file_uploaded", "files", fileId);
        });
      } catch (e) {
        await storage(config, `object/${encodeURIComponent(config.bucket)}`, {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prefixes: [path] }),
        }).catch(() => {});
        throw e;
      }
      res.status(201).json({ id: fileId });
    },
  );
  r.get("/files/:id/url", async (req, res) => {
    const fileId = id.parse(req.params.id),
      {
        rows: [file],
      } = await db.query(
        "SELECT * FROM files WHERE id=$1 AND deleted_at IS NULL",
        [fileId],
      );
    if (!file) fail(404, "NOT_FOUND", "Berkas tidak ditemukan.");
    ownStudent(req, file.student_id);
    if (
      req.user.role !== "management" &&
      !(
        await db.query(
          "SELECT 1 FROM achievements WHERE file_id=$1 UNION ALL SELECT 1 FROM document_links WHERE file_id=$1",
          [fileId],
        )
      ).rowCount
    )
      fail(404, "NOT_FOUND", "Berkas belum diterbitkan.");
    const result = await storage(
      config,
      `object/sign/${encodeURIComponent(config.bucket)}/${file.object_path}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expiresIn: 300 }),
      },
    );
    const body = await result.json();
    const signed = body.signedURL || body.signedUrl;
    if (typeof signed !== "string")
      fail(502, "STORAGE_ERROR", "URL penyimpanan tidak tersedia.");
    const url = signed.startsWith("https://")
      ? signed
      : `${new URL(config.supabaseUrl).origin}/storage/v1/${signed.replace(/^\//, "")}`;
    if (new URL(url).origin !== new URL(config.supabaseUrl).origin)
      fail(502, "STORAGE_ERROR", "URL penyimpanan tidak sesuai.");
    await audit(db, req.user.id, "file_access", "files", file.id, null, true);
    const destination = new URL(url);
    if (req.query.download === "true")
      destination.searchParams.set("download", file.name);
    res.json({ url: destination.href, mime: file.mime, expires_in: 300 });
  });
  r.get("/document-links/:id/open", async (req, res) => {
    const rowId = id.parse(req.params.id),
      {
        rows: [doc],
      } = await db.query("SELECT * FROM document_links WHERE id=$1", [rowId]);
    if (!doc) fail(404, "NOT_FOUND", "Dokumen tidak ditemukan.");
    ownStudent(req, doc.student_id);
    if (doc.file_id)
      return res.redirect(
        307,
        "../../files/" +
          doc.file_id +
          "/url" +
          (req.query.download === "true" ? "?download=true" : ""),
      );
    await audit(
      db,
      req.user.id,
      "document_access",
      "document_links",
      doc.id,
      null,
      true,
    );
    const download = z
      .enum(["true", "false"])
      .default("false")
      .parse(req.query.download);
    res.json({
      url:
        download === "true"
          ? `https://drive.google.com/uc?export=download&id=${driveFileId(doc.url)}`
          : doc.url,
    });
  });
  return r;
}
