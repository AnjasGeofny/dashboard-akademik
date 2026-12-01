import { Router } from "express";
import { z } from "zod";
import { id, pageQuery } from "../academic/models.js";
import { ownStudent } from "../../middleware/security.js";
import { fail } from "../../errors.js";
const round = (v) =>
  v === null || v === undefined ? null : Math.round(Number(v) * 10) / 10;
export function metric(row) {
  return {
    ...row,
    average_score: round(row.average_score),
    highest_score: round(row.highest_score),
    lowest_score: round(row.lowest_score),
    attendance_percentage: round(row.attendance_percentage),
  };
}
export function analyticsRoutes(db) {
  const r = Router();
  r.get("/overview", async (req, res) => {
    if (req.user.role === "student")
      fail(403, "FORBIDDEN", "Ringkasan sekolah hanya untuk staf.");
    const semester = id.parse(req.query.semester_id);
    const classId = req.query.class_id ? id.parse(req.query.class_id) : null;
    const grade = req.query.grade_level
      ? z.coerce.number().int().min(10).max(12).parse(req.query.grade_level)
      : null;
    const {
      rows: [summary],
    } = await db.query(
      `SELECT count(*)::int AS total_students,count(DISTINCT class_id)::int AS total_classes,
      count(*) FILTER(WHERE status='Perlu Perhatian')::int AS perhatian,count(*) FILTER(WHERE status='Perlu Dipantau')::int AS dipantau,
      count(*) FILTER(WHERE status='Baik')::int AS baik,count(*) FILTER(WHERE status IS NULL)::int AS incomplete,
      avg(average_score) AS average_score,count(average_score)::int AS students_with_grades,
      100.0*sum(hadir)/nullif(sum(total_days),0) AS attendance_percentage
      FROM student_metrics WHERE semester_id=$1 AND ($2::uuid IS NULL OR class_id=$2) AND ($3::int IS NULL OR grade_level=$3)`,
      [semester, classId, grade],
    );
    const { rows: classes } = await db.query(
      `SELECT c.id AS class_id,c.name AS label,c.homeroom_teacher,c.grade_level,count(m.student_id)::int AS total,
      count(*) FILTER(WHERE m.status='Baik')::int AS baik,count(*) FILTER(WHERE m.status='Perlu Dipantau')::int AS dipantau,
      count(*) FILTER(WHERE m.status='Perlu Perhatian')::int AS perhatian,count(m.student_id) FILTER(WHERE m.status IS NULL)::int AS incomplete
      FROM classes c JOIN semesters s ON s.academic_year_id=c.academic_year_id LEFT JOIN student_metrics m ON m.class_id=c.id AND m.semester_id=s.id
      WHERE s.id=$1 AND ($2::uuid IS NULL OR c.id=$2) AND ($3::int IS NULL OR c.grade_level=$3) GROUP BY c.id ORDER BY c.grade_level,c.name`,
      [semester, classId, grade],
    );
    res.json({ summary: metric(summary), classes });
  });
  r.get("/students", async (req, res) => {
    const { page, limit, search } = pageQuery(req.query),
      semester = id.parse(req.query.semester_id);
    const values = [semester, `%${search}%`],
      where = ["semester_id=$1", "(name ILIKE $2 OR nis ILIKE $2)"];
    if (req.user.role === "student") {
      values.push(req.user.student_id);
      where.push(`student_id=$${values.length}`);
    }
    if (req.query.class_id) {
      values.push(id.parse(req.query.class_id));
      where.push(`class_id=$${values.length}`);
    }
    if (req.query.grade_level) {
      values.push(
        z.coerce.number().int().min(10).max(12).parse(req.query.grade_level),
      );
      where.push(`grade_level=$${values.length}`);
    }
    if (req.query.status) {
      const status = z
        .enum([
          "Baik",
          "Perlu Dipantau",
          "Perlu Perhatian",
          "incomplete",
          "attention",
        ])
        .parse(req.query.status);
      if (status === "incomplete") where.push("status IS NULL");
      else if (status === "attention")
        where.push("status IN ('Perlu Dipantau','Perlu Perhatian')");
      else {
        values.push(status);
        where.push(`status=$${values.length}`);
      }
    }
    const sort = z
      .enum(["name", "class_name", "average_score", "attendance_percentage"])
      .default("name")
      .parse(req.query.sort);
    const direction = z
      .enum(["asc", "desc"])
      .default("asc")
      .parse(req.query.order);
    const clause = where.join(" AND ");
    const total = Number(
      (
        await db.query(
          `SELECT count(*) FROM student_metrics WHERE ${clause}`,
          values,
        )
      ).rows[0].count,
    );
    const { rows } = await db.query(
      `SELECT * FROM student_metrics WHERE ${clause} ORDER BY ${sort} ${direction} NULLS LAST,student_id LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
      [...values, limit, (page - 1) * limit],
    );
    res.json({ data: rows.map(metric), page, limit, total });
  });
  r.get("/students/:id", async (req, res) => {
    const student = id.parse(req.params.id);
    ownStudent(req, student);
    const semester = id.parse(req.query.semester_id);
    const {
      rows: [profile],
    } = await db.query("SELECT * FROM students WHERE id=$1", [student]);
    if (!profile) fail(404, "NOT_FOUND", "Siswa tidak ditemukan.");
    const {
      rows: [summary],
    } = await db.query(
      "SELECT * FROM student_metrics WHERE student_id=$1 AND semester_id=$2",
      [student, semester],
    );
    const semesterSource = req.user.role === "student"
      ? "(SELECT s.* FROM semesters s JOIN enrollments e ON e.semester_id=s.id WHERE e.student_id=$1)"
      : "semesters";
    const { rows: series } = await db.query(
      `SELECT s.id AS semester_id,s.name||' '||y.name AS label,m.class_name,m.average_score,m.attendance_percentage,
      coalesce(m.subjects_recorded,0)::int AS subjects_recorded,coalesce(m.subjects_expected,0)::int AS subjects_expected,m.status
      FROM ${semesterSource} s JOIN academic_years y ON y.id=s.academic_year_id
      LEFT JOIN student_metrics m ON m.semester_id=s.id AND m.student_id=$1 ORDER BY s.starts_on LIMIT 100`,
      [student],
    );
    const { rows: subjects } = await db.query(
      `SELECT su.id AS subject_id,su.code,su.name AS subject,g.score FROM report_grades g JOIN subjects su ON su.id=g.subject_id
      WHERE g.student_id=$1 AND g.semester_id=$2 ORDER BY su.name`,
      [student, semester],
    );
    const { rows: attendance } = await db.query(
      `SELECT to_char(month,'YYYY-MM') AS month,total_days,hadir,izin,sakit,alpa FROM attendance_monthly WHERE student_id=$1 AND semester_id=$2 AND NOT EXISTS(SELECT 1 FROM attendance_semester WHERE student_id=$1 AND semester_id=$2) ORDER BY month`,
      [student, semester],
    );
    const { rows: subjectSeries } = await db.query(
      `SELECT su.code,su.name,s.id AS semester_id,s.name||' '||y.name AS label,g.score
      FROM ${semesterSource} s JOIN academic_years y ON y.id=s.academic_year_id CROSS JOIN subjects su
      LEFT JOIN report_grades g ON g.semester_id=s.id AND g.subject_id=su.id AND g.student_id=$1
      WHERE su.id IN(SELECT subject_id FROM report_grades WHERE student_id=$1) ORDER BY su.code,s.starts_on LIMIT 2000`,
      [student],
    );
    const {
      rows: [attendanceSummary],
    } = await db.query(
      `SELECT coalesce(sum(total_days),0)::int AS total_days,coalesce(sum(hadir),0)::int AS hadir,
      coalesce(sum(izin),0)::int AS izin,coalesce(sum(sakit),0)::int AS sakit,coalesce(sum(alpa),0)::int AS alpha
      FROM student_metrics WHERE student_id=$1 AND semester_id=$2`,
      [student, semester],
    );
    res.json({
      student: profile,
      attendance_summary: attendanceSummary,
      summary: summary ? metric(summary) : null,
      series: series.map(metric),
      subjects: subjects.map((s) => ({ ...s, score: round(s.score) })),
      attendance,
      subject_series: subjectSeries.map((s) => ({
        ...s,
        score: round(s.score),
      })),
    });
  });
  r.get("/subjects", async (req, res) => {
    if (req.user.role === "student")
      fail(403, "FORBIDDEN", "Analisis sekolah hanya untuk staf.");
    const semester = id.parse(req.query.semester_id),
      { page, limit } = pageQuery(req.query);
    const { rows } = await db.query(
      `SELECT s.id,s.code,s.name,avg(g.score) AS average_score,count(g.score)::int AS students_recorded
      FROM subjects s JOIN report_grades g ON g.subject_id=s.id WHERE g.semester_id=$1 GROUP BY s.id ORDER BY s.name LIMIT $2 OFFSET $3`,
      [semester, limit, (page - 1) * limit],
    );
    const total = Number(
      (
        await db.query(
          "SELECT count(DISTINCT subject_id) FROM report_grades WHERE semester_id=$1",
          [semester],
        )
      ).rows[0].count,
    );
    res.json({ data: rows.map(metric), page, limit, total });
  });
  return r;
}
