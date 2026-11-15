import { models } from "../academic/models.js";
import { templates } from "./templates.js";
import { fail } from "../../errors.js";
export async function resolveRow(db, kind, row) {
  if (kind === "students")
    return models.students.schema.parse({
      nis: row.nis,
      nisn: row.nisn || null,
      name: row.nama_lengkap,
      gender: row.jenis_kelamin,
      parent_name: row.nama_orang_tua,
    });
  if (kind === "subjects")
    return models.subjects.schema.parse({
      code: row.kode_mapel,
      name: row.nama_mapel,
      category: row.kategori,
    });
  const {
    rows: [period],
  } = await db.query(
    `SELECT s.* FROM semesters s JOIN academic_years y ON y.id=s.academic_year_id WHERE y.name=$1 AND s.name=$2`,
    [row.tahun_ajaran, row.semester],
  );
  if (!period || period.locked)
    throw new Error("Semester tidak ditemukan atau terkunci.");
  const {
    rows: [klass],
  } = await db.query(
    "SELECT * FROM classes WHERE academic_year_id=$1 AND code=$2 AND active",
    [period.academic_year_id, row.kode_kelas],
  );
  if (!klass) throw new Error("Kelas tidak ditemukan pada tahun ajaran ini.");
  let student, subject;
  if (kind !== "class-subjects") {
    student = (
      await db.query(
        "SELECT * FROM students WHERE nis=$1 AND status='active'",
        [row.nis],
      )
    ).rows[0];
    if (!student) throw new Error("NIS siswa aktif tidak ditemukan.");
  }
  if (["grades", "class-subjects"].includes(kind)) {
    subject = (
      await db.query("SELECT * FROM subjects WHERE code=$1 AND active", [
        row.kode_mapel,
      ])
    ).rows[0];
    if (!subject) throw new Error("Kode mapel tidak ditemukan.");
  }
  if (kind === "enrollments") {
    const {
      rows: [old],
    } = await db.query(
      "SELECT class_id FROM enrollments WHERE student_id=$1 AND semester_id=$2",
      [student.id, period.id],
    );
    if (old && old.class_id !== klass.id)
      throw new Error(
        "Perubahan kelas siswa harus melalui formulir penempatan.",
      );
    return {
      student_id: student.id,
      semester_id: period.id,
      class_id: klass.id,
    };
  }
  if (kind === "class-subjects")
    return {
      class_id: klass.id,
      semester_id: period.id,
      subject_id: subject.id,
    };
  if (
    !(
      await db.query(
        "SELECT 1 FROM enrollments WHERE student_id=$1 AND semester_id=$2 AND class_id=$3",
        [student.id, period.id, klass.id],
      )
    ).rowCount
  )
    throw new Error("Siswa tidak terdaftar di kelas/semester ini.");
  if (kind === "grades") {
    if (
      !(
        await db.query(
          "SELECT 1 FROM class_subjects WHERE class_id=$1 AND semester_id=$2 AND subject_id=$3",
          [klass.id, period.id, subject.id],
        )
      ).rowCount
    )
      throw new Error("Mapel tidak diajarkan pada kelas ini.");
    if (
      !/^(?:\d{1,3})(?:\.\d{1,2})?$/.test(row.nilai) ||
      Number(row.nilai) > 100
    )
      throw new Error("Nilai wajib diisi angka 0–100, maksimal dua desimal.");
    return {
      student_id: student.id,
      semester_id: period.id,
      subject_id: subject.id,
      score: Number(row.nilai),
    };
  }
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(row.bulan))
    throw new Error("Bulan harus YYYY-MM.");
  const month = `${row.bulan}-01`,
    start = period.starts_on.slice(0, 7),
    end = period.ends_on.slice(0, 7);
  if (row.bulan < start || row.bulan > end)
    throw new Error("Bulan berada di luar semester.");
  const fields = ["hari_efektif", "hadir", "izin", "sakit", "alpa"];
  if (fields.some((k) => !/^\d{1,2}$/.test(row[k])))
    throw new Error("Kehadiran wajib bilangan bulat nonnegatif.");
  const [total, hadir, izin, sakit, alpa] = fields.map((k) => Number(row[k]));
  if (total > 31 || hadir + izin + sakit + alpa !== total)
    throw new Error(
      "Jumlah kehadiran harus sama dengan hari efektif (maksimal 31).",
    );
  return {
    student_id: student.id,
    semester_id: period.id,
    month,
    total_days: total,
    hadir,
    izin,
    sakit,
    alpa,
  };
}
export async function existingRow(db, kind, data) {
  const { table, keys } = templates[kind];
  return (
    await db.query(
      `SELECT * FROM ${table} WHERE ${keys.map((k, i) => `${k}=$${i + 1}`).join(" AND ")}`,
      keys.map((k) => data[k]),
    )
  ).rows[0];
}
export function compareRow(before, data) {
  if (!before) return "new";
  return Object.entries(data).every(([k, v]) =>
    typeof v === "number"
      ? before[k] !== null && Number(before[k]) === v
      : String(
          before[k] instanceof Date
            ? before[k].toISOString().slice(0, 10)
            : before[k],
        ) === String(v),
  )
    ? "unchanged"
    : "updated";
}
export async function validateRows(db, kind, rows) {
  const seen = new Set();
  const result = [];
  for (const row of rows) {
    try {
      const data = await resolveRow(db, kind, row.data),
        key = templates[kind].keys.map((k) => data[k]).join("|");
      if (seen.has(key)) throw new Error("Kunci data duplikat dalam file.");
      seen.add(key);
      const before = await existingRow(db, kind, data);
      if (kind === "students" && before) {
        data.status = before.status;
        data.graduation_year = before.graduation_year;
      }
      if (kind === "subjects" && before) data.active = before.active;
      result.push({
        ...row,
        resolved: data,
        before: before || null,
        errors: [],
        change: compareRow(before, data),
      });
    } catch (error) {
      result.push({
        ...row,
        errors: [
          {
            message:
              error.name === "ZodError"
                ? "Isian master tidak sesuai."
                : error.message,
          },
        ],
        change: "error",
      });
    }
  }
  return result;
}
export function requireTemplate(kind) {
  if (!Object.hasOwn(templates, kind))
    fail(400, "IMPORT_TYPE", "Jenis impor tidak dikenal.");
  return templates[kind];
}
