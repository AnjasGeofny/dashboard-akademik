import { Router } from "express";
import { z } from "zod";
import { randomBytes } from "node:crypto";
import { models, id, text, pageQuery } from "./models.js";
import { transaction, audit } from "../../db/pool.js";
import {
  management,
  recentAuth,
  ownStudent,
} from "../../middleware/security.js";
import { hashPassword } from "../auth/crypto.js";
import { fail } from "../../errors.js";
export async function saveRow(c, table, data, rowId) {
  const fields = Object.keys(data),
    values = Object.values(data);
  const sql = rowId
    ? `UPDATE ${table} SET ${fields.map((k, i) => `${k}=$${i + 1}`).join(",")} WHERE id=$${fields.length + 1} RETURNING *`
    : `INSERT INTO ${table}(${fields.join(",")}) VALUES(${fields.map((_, i) => `$${i + 1}`).join(",")}) RETURNING *`;
  const {
    rows: [row],
  } = await c.query(sql, rowId ? [...values, rowId] : values);
  if (!row) fail(404, "NOT_FOUND", "Data tidak ditemukan.");
  return row;
}
export async function mutate(db, actor, entity, rowId, fn) {
  return transaction(db, async (c) => {
    await c.query("SELECT * FROM data_revision WHERE id=1 FOR UPDATE");
    const before = rowId
      ? (await c.query(`SELECT * FROM ${entity} WHERE id=$1`, [rowId])).rows[0]
      : null;
    const row = await fn(c);
    await audit(
      c,
      actor,
      rowId ? "updated" : "created",
      entity,
      row?.id || rowId,
      { before, after: row },
    );
    await c.query("UPDATE data_revision SET revision=revision+1 WHERE id=1");
    return row;
  });
}
export function academicRoutes(db) {
  const router = Router();
  for (const [route, { table, schema }] of Object.entries(models)) {
    router.get(`/${route}`, async (req, res) => {
      const { page, limit, search } = pageQuery(req.query),
        values = [];
      const where = [];
      if (
        req.user.role === "student" &&
        ["students", "enrollments"].includes(table)
      ) {
        values.push(req.user.student_id);
        where.push(
          `${table === "students" ? "id" : "student_id"}=$${values.length}`,
        );
      }
      if (
        search &&
        ["students", "subjects", "classes", "extracurriculars"].includes(table)
      ) {
        values.push(`%${search}%`);
        where.push(`name ILIKE $${values.length}`);
      }
      for (const key of ["academic_year_id", "semester_id", "class_id"])
        if (req.query[key] && key in schema.shape) {
          values.push(id.parse(req.query[key]));
          where.push(`${key}=$${values.length}`);
        }
      const clause = where.length ? ` WHERE ${where.join(" AND ")}` : "";
      const total = Number(
        (await db.query(`SELECT count(*) FROM ${table}${clause}`, values))
          .rows[0].count,
      );
      const { rows } = await db.query(
        `SELECT * FROM ${table}${clause} ORDER BY id LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
        [...values, limit, (page - 1) * limit],
      );
      const refTables = {
        academic_year_id: "academic_years",
        semester_id: "semesters",
        class_id: "classes",
        student_id: "students",
        subject_id: "subjects",
      };
      for (const [field, refTable] of Object.entries(refTables)) {
        const ids = [...new Set(rows.map((row) => row[field]).filter(Boolean))];
        if (!ids.length) continue;
        const records = await db.query(
          `SELECT id,name FROM ${refTable} WHERE id=ANY($1::uuid[])`,
          [ids],
        );
        const names = new Map(records.rows.map((row) => [row.id, row.name]));
        rows.forEach((row) => {
          row[field.replace("_id", "_name")] = names.get(row[field]);
        });
      }
      if (["semesters", "classes"].includes(table))
        rows.forEach((row) => {
          row.label = `${row.name} · ${row.academic_year_name}`;
        });
      res.json({ data: rows, page, limit, total });
    });
    router.get(`/${route}/:id`, async (req, res) => {
      const rowId = id.parse(req.params.id);
      if (table === "students") ownStudent(req, rowId);
      const {
        rows: [row],
      } = await db.query(`SELECT * FROM ${table} WHERE id=$1`, [rowId]);
      if (
        !row ||
        (req.user.role === "student" &&
          table === "enrollments" &&
          row.student_id !== req.user.student_id)
      )
        fail(404, "NOT_FOUND", "Data tidak ditemukan.");
      res.json({ data: row });
    });
    for (const method of ["post", "put"])
      router[method](
        `/${route}${method === "put" ? "/:id" : ""}`,
        management,
        async (req, res) => {
          const data = schema.parse(req.body),
            rowId = req.params.id ? id.parse(req.params.id) : null;
          const row = await mutate(db, req.user.id, table, rowId, async (c) => {
            if (table === "enrollments" && rowId) {
              const {
                rows: [old],
              } = await c.query("SELECT * FROM enrollments WHERE id=$1", [
                rowId,
              ]);
              if (
                old &&
                (old.class_id !== data.class_id ||
                  old.semester_id !== data.semester_id ||
                  old.student_id !== data.student_id)
              ) {
                const used = await c.query(
                  "SELECT 1 FROM report_grades WHERE student_id=$1 AND semester_id=$2 UNION ALL SELECT 1 FROM attendance_monthly WHERE student_id=$1 AND semester_id=$2 LIMIT 1",
                  [old.student_id, old.semester_id],
                );
                if (used.rowCount)
                  fail(
                    409,
                    "ENROLLMENT_USED",
                    "Penempatan sudah mempunyai nilai atau kehadiran.",
                  );
              }
            }
            if (table === "semesters") {
              const {
                rows: [year],
              } = await c.query("SELECT * FROM academic_years WHERE id=$1", [
                data.academic_year_id,
              ]);
              if (
                !year ||
                data.starts_on < year.starts_on ||
                data.ends_on > year.ends_on
              )
                fail(
                  400,
                  "PERIOD_RANGE",
                  "Tanggal semester harus berada dalam tahun ajaran.",
                );
            }
            const saved = await saveRow(c, table, data, rowId);
            if (table === "students" && rowId) {
              await c.query(
                `UPDATE users SET username=$1,active=CASE WHEN $2='inactive' THEN false ELSE active END,auth_version=auth_version+1 WHERE student_id=$3`,
                [data.nis, data.status, rowId],
              );
              await c.query(
                "DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE student_id=$1)",
                [rowId],
              );
            }
            return saved;
          });
          res.status(rowId ? 200 : 201).json({ data: row });
        },
      );
  }
  router.get("/users", management, async (req, res) => {
    const { page, limit } = pageQuery(req.query);
    const { rows } = await db.query(
      "SELECT id,username,name,role,student_id,active,mfa_enabled,must_change_password FROM users ORDER BY username LIMIT $1 OFFSET $2",
      [limit, (page - 1) * limit],
    );
    res.json({
      data: rows,
      page,
      limit,
      total: Number(
        (await db.query("SELECT count(*) FROM users")).rows[0].count,
      ),
    });
  });
  router.post("/users", management, recentAuth, async (req, res) => {
    const data = z
      .object({
        username: z.string().regex(/^[a-zA-Z0-9._-]{1,100}$/),
        name: text,
        role: z.enum(["management", "teacher", "student"]),
        student_id: id.nullable().default(null),
      })
      .strict()
      .parse(req.body);
    const temporary = randomBytes(18).toString("base64url");
    const row = await transaction(db, async (c) => {
      if (data.role === "student") {
        const {
          rows: [s],
        } = await c.query("SELECT nis FROM students WHERE id=$1", [
          data.student_id,
        ]);
        if (!s) fail(400, "STUDENT_REQUIRED", "Siswa harus dipilih.");
        data.username = s.nis;
      } else if (data.student_id)
        fail(400, "INVALID_ROLE", "Akun staf tidak memiliki student_id.");
      const {
        rows: [u],
      } = await c.query(
        `INSERT INTO users(username,name,role,student_id,password_hash,temporary_expires_at) VALUES($1,$2,$3,$4,$5,now()+interval '24 hours') RETURNING id,username`,
        [
          data.username.toLowerCase(),
          data.name,
          data.role,
          data.student_id,
          await hashPassword(temporary),
        ],
      );
      await audit(
        c,
        req.user.id,
        "account_created",
        "users",
        u.id,
        { role: data.role },
        true,
      );
      return u;
    });
    res.status(201).json({ data: row, temporary_password: temporary });
  });
  router.patch("/users/:id", management, recentAuth, async (req, res) => {
    const rowId = id.parse(req.params.id),
      data = z.object({ active: z.boolean() }).strict().parse(req.body);
    if (rowId === req.user.id)
      fail(400, "SELF_LOCK", "Tidak dapat menonaktifkan akun sendiri.");
    await transaction(db, async (c) => {
      const changed = await c.query(
        "UPDATE users SET active=$1,auth_version=auth_version+1 WHERE id=$2 RETURNING id",
        [data.active, rowId],
      );
      if (!changed.rowCount) fail(404, "NOT_FOUND", "Akun tidak ditemukan.");
      await c.query("DELETE FROM sessions WHERE user_id=$1", [rowId]);
      await audit(
        c,
        req.user.id,
        "account_active_changed",
        "users",
        rowId,
        data,
        true,
      );
    });
    res.json({ message: "Status akun diperbarui." });
  });
  router.put("/users/:id/role", management, recentAuth, async (req, res) => {
    const rowId = id.parse(req.params.id),
      data = z
        .object({
          role: z.enum(["management", "teacher", "student"]),
          student_id: id.nullable().default(null),
        })
        .strict()
        .parse(req.body);
    if (rowId === req.user.id)
      fail(400, "SELF_ROLE", "Peran akun sendiri tidak dapat diubah.");
    await transaction(db, async (c) => {
      const {
        rows: [before],
      } = await c.query(
        "SELECT id,username,role,student_id FROM users WHERE id=$1 FOR UPDATE",
        [rowId],
      );
      if (!before) fail(404, "NOT_FOUND", "Akun tidak ditemukan.");
      let username = before.username;
      if (data.role === "student") {
        const {
          rows: [student],
        } = await c.query("SELECT nis FROM students WHERE id=$1", [
          data.student_id,
        ]);
        if (!student)
          fail(400, "STUDENT_REQUIRED", "Pilih siswa untuk akun ini.");
        username = student.nis;
      } else if (data.student_id)
        fail(400, "INVALID_ROLE", "Akun staf tidak dihubungkan ke siswa.");
      await c.query(
        "UPDATE users SET role=$1,student_id=$2,username=$3,auth_version=auth_version+1 WHERE id=$4",
        [data.role, data.student_id, username, rowId],
      );
      await c.query("DELETE FROM sessions WHERE user_id=$1", [rowId]);
      await audit(
        c,
        req.user.id,
        "role_changed",
        "users",
        rowId,
        { before, after: data },
        true,
      );
    });
    res.json({ message: "Peran diubah dan seluruh sesi akun dicabut." });
  });
  router.post(
    "/users/:id/reset-password",
    management,
    recentAuth,
    async (req, res) => {
      const rowId = id.parse(req.params.id),
        temporary = randomBytes(18).toString("base64url");
      await transaction(db, async (c) => {
        const {
          rows: [u],
        } = await c.query("SELECT * FROM users WHERE id=$1 FOR UPDATE", [
          rowId,
        ]);
        if (!u) fail(404, "NOT_FOUND", "Akun tidak ditemukan.");
        if (u.role === "management")
          fail(
            403,
            "OPERATOR_REQUIRED",
            "Pemulihan akun pengelola dilakukan oleh operator sekolah.",
          );
        await c.query(
          `UPDATE users SET password_hash=$1,must_change_password=true,temporary_expires_at=now()+interval '24 hours',auth_version=auth_version+1 WHERE id=$2`,
          [await hashPassword(temporary), rowId],
        );
        await c.query("DELETE FROM sessions WHERE user_id=$1", [rowId]);
        await audit(
          c,
          req.user.id,
          "password_reset",
          "users",
          rowId,
          null,
          true,
        );
      });
      res.json({ temporary_password: temporary });
    },
  );
  router.get("/audit-logs", management, async (req, res) => {
    const { page, limit } = pageQuery(req.query);
    const { rows } = await db.query(
      "SELECT * FROM audit_logs ORDER BY id DESC LIMIT $1 OFFSET $2",
      [limit, (page - 1) * limit],
    );
    res.json({ data: rows, page, limit });
  });
  return router;
}
