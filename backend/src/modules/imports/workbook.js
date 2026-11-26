import {
  checkStudentUsername,
  createStudentAccount,
} from "../auth/student-account.js";
import { fail } from "../../errors.js";
import { models } from "../academic/models.js";
import { saveRow } from "../academic/routes.js";
import { audit } from "../../db/pool.js";
import { compareRow } from "./service.js";
import { academicSheets } from "./templates.js";

export async function workbookTemplate(wb, db, semesterId) {
  const {
    rows: [period],
  } = await db.query(
    "SELECT s.name,y.name AS year,y.id FROM semesters s JOIN academic_years y ON y.id=s.academic_year_id WHERE s.id=$1 AND NOT s.locked",
    [semesterId],
  );
  if (!period) fail(400, "PERIOD", "Pilih semester yang terbuka.");
  for (const [name, columns] of Object.entries(academicSheets)) {
    const sheet = wb.addWorksheet(name);
    sheet.addRow(columns);
    sheet.columns.forEach((col) => {
      col.numFmt = "@";
      col.width = 22;
    });
  }
  const instructions = wb.addWorksheet("Petunjuk");
  instructions.addRows([
    ["Tahun ajaran", period.year],
    ["Semester", period.name],
    [
      "Siswa dan Kelas",
      "NIS dan kode kelas wajib. Untuk siswa baru isi nama lengkap dan jenis kelamin (L/P). NISN dan nama orang tua opsional.",
    ],
    ["NIS dan NISN", "Gunakan teks untuk mempertahankan nol di depan."],
    [
      "Nilai Rapor",
      "Satu baris per NIS dan kode mapel. Isi nilai 0 sampai 100. Lewati baris jika nilai belum tersedia.",
    ],
    [
      "Kehadiran Semester",
      "Isi jumlah hari hadir, sakit, alpa dan izin sepanjang semester. Isi 0 untuk kategori yang nihil.",
    ],
    ["Sheet kosong", "Data yang sudah tersimpan dipertahankan."],
  ]);
  instructions.getColumn(1).width = 24;
  instructions.getColumn(2).width = 80;
  instructions.getColumn(2).alignment = { wrapText: true, vertical: "top" };
  instructions.eachRow((row, index) => {
    if (index > 2) row.height = 34;
  });
  const refs = wb.addWorksheet("Referensi");
  refs.addRow(["jenis", "kode", "nama"]);
  for (const r of (
    await db.query(
      "SELECT 'Kelas' AS jenis,code,name FROM classes WHERE academic_year_id=$1 AND active UNION ALL SELECT 'Mapel',code,name FROM subjects WHERE active ORDER BY 1,2",
      [period.id],
    )
  ).rows)
    refs.addRow([r.jenis, r.code, r.name]);
  refs.columns.forEach((c) => (c.width = 26));
}

export async function processWorkbook(db, kind, rows, commit) {
  const seen = new Set();
  const result = [];
  if (!commit) await db.query("SAVEPOINT workbook_preview");
  for (const row of rows) {
    const d = row.data;
    const changes = [];
    async function save(table, data, old) {
      const change = compareRow(old, data);
      if (change === "unchanged") return old;
      const saved = await saveRow(db, table, data, old?.id);
      changes.push(change);
      if (commit)
        await audit(db, commit.actor, "import_row", table, saved.id, {
          before: old,
          after: saved,
          batch_id: commit.batch,
        });
      return saved;
    }
    await db.query("SAVEPOINT workbook_row");
    try {
      const key = JSON.stringify([d.sheet, d.nis, d.kode_mapel]);
      if (seen.has(key)) throw new Error("Data duplikat dalam sheet.");
      seen.add(key);
      let student = (
        await db.query("SELECT * FROM students WHERE nis=$1", [d.nis])
      ).rows[0];
      if (kind === "alumni" || d.sheet === "Siswa dan Kelas") {
        if (kind !== "alumni" && student && student.status !== "active")
          throw new Error("Siswa sudah tidak aktif.");
        const identity = models.students.schema.parse({
          nis: d.nis,
          name: d.nama_lengkap || student?.name,
          gender: d.jenis_kelamin || student?.gender,
          nisn: d.nisn || student?.nisn || null,
          parent_name: d.nama_orang_tua || student?.parent_name || "",
          status: kind === "alumni" ? "graduated" : "active",
          graduation_year: kind === "alumni" ? Number(d.tahun_lulus) : null,
        });
        const needsAccount = kind === "academic" && !student;
        if (needsAccount && !commit) await checkStudentUsername(db, d.nis);
        student = await save("students", identity, student);
        if (needsAccount && commit)
          commit.accounts.push(
            await createStudentAccount(
              db,
              student,
              commit.actor,
              commit.issued,
            ),
          );
      }
      if (kind === "academic") {
        const period = (
          await db.query(
            "SELECT s.* FROM semesters s JOIN academic_years y ON y.id=s.academic_year_id WHERE s.name=$1 AND y.name=$2 AND NOT s.locked",
            [d.semester, d.tahun_ajaran],
          )
        ).rows[0];
        if (!period) throw new Error("Semester tidak ditemukan atau terkunci.");
        if (student?.status !== "active")
          throw new Error("NIS siswa aktif tidak ditemukan.");
        const ids = { student_id: student.id, semester_id: period.id };
        const args = [student.id, period.id];
        const enrollment = (
          await db.query(
            "SELECT * FROM enrollments WHERE student_id=$1 AND semester_id=$2",
            args,
          )
        ).rows[0];
        if (d.sheet === "Siswa dan Kelas") {
          const klass = (
            await db.query(
              "SELECT id FROM classes WHERE academic_year_id=$1 AND code=$2 AND active",
              [period.academic_year_id, d.kode_kelas],
            )
          ).rows[0];
          if (!klass)
            throw new Error("Kode kelas tidak ditemukan pada periode ini.");
          if (enrollment && enrollment.class_id !== klass.id)
            throw new Error(
              "Penempatan berbeda. Periksa melalui formulir penempatan.",
            );
          await save("enrollments", { ...ids, class_id: klass.id }, enrollment);
        } else {
          if (!enrollment)
            throw new Error("Siswa belum ditempatkan pada semester ini.");
          if (d.sheet === "Nilai Rapor") {
            const subject = (
              await db.query(
                "SELECT id FROM subjects WHERE code=$1 AND active",
                [d.kode_mapel],
              )
            ).rows[0];
            if (!subject) throw new Error("Kode mapel tidak ditemukan.");
            if (!/^\d{1,3}(\.\d{1,2})?$/.test(d.nilai) || Number(d.nilai) > 100)
              throw new Error("Nilai harus 0–100, maksimal dua desimal.");
            const old = (
              await db.query(
                "SELECT * FROM report_grades WHERE student_id=$1 AND semester_id=$2 AND subject_id=$3",
                [...args, subject.id],
              )
            ).rows[0];
            await save(
              "report_grades",
              { ...ids, subject_id: subject.id, score: Number(d.nilai) },
              old,
            );
          } else {
            const counts = {};
            for (const k of ["hadir", "sakit", "alpa", "izin"]) {
              if (!/^\d{1,3}$/.test(d[k]))
                throw new Error(k + " harus berupa bilangan bulat nonnegatif.");
              counts[k] = Number(d[k]);
            }
            if (Object.values(counts).reduce((a, b) => a + b, 0) > 366)
              throw new Error("Jumlah hari melebihi satu tahun.");
            const old = (
              await db.query(
                "SELECT * FROM attendance_semester WHERE student_id=$1 AND semester_id=$2",
                args,
              )
            ).rows[0];
            await save("attendance_semester", { ...ids, ...counts }, old);
          }
        }
      }
      result.push({
        ...row,
        change: changes.includes("new")
          ? "new"
          : changes.length
            ? "updated"
            : "unchanged",
        errors: [],
      });
    } catch (e) {
      await db.query("ROLLBACK TO workbook_row");
      if (commit) throw e;
      result.push({
        ...row,
        change: "error",
        errors: [
          {
            message:
              e.name === "ZodError"
                ? "Periksa identitas siswa atau tahun lulus."
                : e.message,
          },
        ],
      });
    }
    await db.query("RELEASE workbook_row");
  }
  if (!commit) {
    await db.query("ROLLBACK TO workbook_preview");
    await db.query("RELEASE workbook_preview");
  }
  return result;
}
