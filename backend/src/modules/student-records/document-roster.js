import { Router } from "express";
import { z } from "zod";
import { id, pageQuery } from "../academic/models.js";
import { fail } from "../../errors.js";

export function documentRoster(db) {
  const r = Router();
  function staff(req) {
    if (req.user.role === "student")
      fail(403, "FORBIDDEN", "Daftar siswa hanya untuk staf.");
  }
  r.get("/document-roster/groups", async (req, res) => {
    staff(req);
    const mode = z.enum(["active", "graduated"]).parse(req.query.mode);
    if (mode === "graduated") {
      const { rows } = await db.query(
        "SELECT graduation_year,count(*)::int AS total FROM students WHERE status='graduated' GROUP BY graduation_year ORDER BY graduation_year DESC NULLS LAST",
      );
      return res.json({ data: rows });
    }
    const semester = id.parse(req.query.semester_id);
    const { rows } = await db.query(
      `SELECT c.id AS class_id,c.name AS label,c.grade_level,c.homeroom_teacher,count(st.id)::int AS total
      FROM classes c JOIN semesters s ON s.academic_year_id=c.academic_year_id
      LEFT JOIN enrollments e ON e.class_id=c.id AND e.semester_id=s.id
      LEFT JOIN students st ON st.id=e.student_id AND st.status='active'
      WHERE s.id=$1 GROUP BY c.id ORDER BY c.grade_level,c.name`,
      [semester],
    );
    res.json({ data: rows });
  });
  r.get("/document-roster", async (req, res) => {
    staff(req);
    const { page, limit, search } = pageQuery(req.query);
    const mode = z.enum(["active", "graduated"]).parse(req.query.mode);
    const sort = z.enum(["name", "nis"]).default("name").parse(req.query.sort);
    const order = z.enum(["asc", "desc"]).default("asc").parse(req.query.order);
    const args = [mode, `%${search}%`],
      where = ["s.status=$1", "(s.name ILIKE $2 OR s.nis ILIKE $2)"];
    let from = "students s",
      extra = "";
    if (mode === "active") {
      args.push(id.parse(req.query.semester_id), id.parse(req.query.class_id));
      from +=
        " JOIN enrollments e ON e.student_id=s.id JOIN classes c ON c.id=e.class_id";
      where.push("e.semester_id=$3", "e.class_id=$4");
      extra = ",c.name AS class_name";
    } else if (req.query.graduation_year === "unknown")
      where.push("s.graduation_year IS NULL");
    else {
      args.push(
        z.coerce
          .number()
          .int()
          .min(1900)
          .max(2200)
          .parse(req.query.graduation_year),
      );
      where.push("s.graduation_year=$3");
    }
    const clause = where.join(" AND ");
    const {
      rows: [count],
    } = await db.query(
      `SELECT count(*)::int AS total FROM ${from} WHERE ${clause}`,
      args,
    );
    const { rows } = await db.query(
      `SELECT s.id,s.name,s.nis,s.gender,s.status,s.graduation_year${extra} FROM ${from} WHERE ${clause} ORDER BY s.${sort} ${order},s.id LIMIT $${args.length + 1} OFFSET $${args.length + 2}`,
      [...args, limit, (page - 1) * limit],
    );
    res.json({ data: rows, total: count.total, page, limit });
  });
  return r;
}
