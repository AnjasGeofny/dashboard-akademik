import "../src/config.js";
import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { createPool, transaction, audit } from "../src/db/pool.js";
import { hashPassword } from "../src/modules/auth/crypto.js";

const url = new URL(process.env.DATABASE_URL);
if (
  process.env.NODE_ENV !== "development" ||
  process.env.ALLOW_DEMO_SEED !== "true" ||
  !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
  !url.pathname.endsWith("_local")
) {
  throw new Error(
    "Seed dummy hanya untuk database lokal berakhiran _local, NODE_ENV=development, dan ALLOW_DEMO_SEED=true.",
  );
}
const db = createPool(url.href);
const marker = "local_demo_400_v1";
const studentCount = 400;
const firstNis = 20260001;
const password = randomBytes(18).toString("base64url");
const subjects = [
  ["MAT", "Matematika"],
  ["BIND", "Bahasa Indonesia"],
  ["BING", "Bahasa Inggris"],
  ["FIS", "Fisika"],
  ["KIM", "Kimia"],
  ["BIO", "Biologi"],
  ["SEJ", "Sejarah"],
  ["PKN", "Pendidikan Pancasila"],
  ["PJOK", "Pendidikan Jasmani"],
  ["SEN", "Seni Budaya"],
];
const firstNames = [
  "Aditya",
  "Alya",
  "Bagas",
  "Citra",
  "Dimas",
  "Dewi",
  "Eko",
  "Farah",
  "Gilang",
  "Hana",
  "Ilham",
  "Intan",
  "Joko",
  "Kirana",
  "Lukman",
  "Laras",
  "Made",
  "Maya",
  "Naufal",
  "Nadia",
  "Oscar",
  "Putri",
  "Pratama",
  "Qonita",
  "Raka",
  "Rani",
  "Satria",
  "Salsa",
  "Tegar",
  "Tiara",
  "Umar",
  "Vina",
  "Wahyu",
  "Wulan",
  "Yusuf",
  "Zahra",
  "Arif",
  "Anisa",
  "Bayu",
  "Bella",
  "Daffa",
  "Dinda",
  "Fajar",
  "Fitri",
  "Hafiz",
  "Indah",
  "Kevin",
  "Melati",
  "Rizky",
  "Nabila",
];
const surnames = [
  "Pratama",
  "Lestari",
  "Saputra",
  "Permata",
  "Wijaya",
  "Kusuma",
  "Nugraha",
  "Safitri",
  "Santoso",
  "Utami",
];
try {
  const result = await transaction(db, async (c) => {
    await c.query("SELECT * FROM data_revision WHERE id=1 FOR UPDATE");
    if (
      (await c.query("SELECT 1 FROM audit_logs WHERE action=$1", [marker]))
        .rowCount
    )
      return { existing: true };
    const upgrade =
      (
        await c.query(
          "SELECT 1 FROM audit_logs WHERE action='local_demo_50_v1' LIMIT 1",
        )
      ).rowCount > 0;
    const existingStudents = (
      await c.query("SELECT id,nis,nisn FROM students ORDER BY nis")
    ).rows;
    if (
      existingStudents.length !== (upgrade ? 50 : 0) ||
      existingStudents.some(
        (student, i) =>
          student.nis !== String(firstNis + i) ||
          student.nisn !== `009900${String(i + 1).padStart(4, "0")}`,
      )
    )
      throw new Error(
        "Seed memerlukan database tanpa siswa atau kumpulan asli 50 siswa dummy lokal.",
      );
    const subjectIds = [];
    for (const [code, name] of subjects) {
      const r = await c.query(
        "INSERT INTO subjects(code,name,category) VALUES($1,$2,'Umum') ON CONFLICT(code) DO UPDATE SET code=excluded.code RETURNING id",
        [code, name],
      );
      subjectIds.push(r.rows[0].id);
    }
    const periods = [];
    for (const [yearName, start, end, semesterSpecs] of [
      [
        "2025/2026",
        "2025-07-01",
        "2026-06-30",
        [
          ["ganjil", "2025-07-01", "2025-12-31"],
          ["genap", "2026-01-01", "2026-06-30"],
        ],
      ],
      [
        "2026/2027",
        "2026-07-01",
        "2027-06-30",
        [["ganjil", "2026-07-01", "2026-12-31"]],
      ],
    ]) {
      const year = (
        await c.query(
          "INSERT INTO academic_years(name,starts_on,ends_on) VALUES($1,$2,$3) ON CONFLICT(name) DO UPDATE SET name=excluded.name RETURNING id",
          [yearName, start, end],
        )
      ).rows[0].id;
      const classes = [];
      const sections = { 10: 0, 11: 0, 12: 0 };
      for (let group = 0; group < 15; group++) {
        const level =
          yearName === "2026/2027"
            ? [10, 10, 11, 11, 12][group % 5]
            : [10, 10, 10, 10, 11][group % 5];
        const code = `${{ 10: "X", 11: "XI", 12: "XII" }[level]}-${++sections[level]}`;
        classes.push(
          (
            await c.query(
              "INSERT INTO classes(academic_year_id,code,name,grade_level,homeroom_teacher) VALUES($1,$2,$2,$3,$4) ON CONFLICT(academic_year_id,code) DO UPDATE SET code=excluded.code RETURNING id",
              [year, code, level, `Wali Kelas Dummy ${group + 1}`],
            )
          ).rows[0].id,
        );
      }
      for (const [name, begin, finish] of semesterSpecs) {
        const semester = (
          await c.query(
            "INSERT INTO semesters(academic_year_id,name,starts_on,ends_on) VALUES($1,$2,$3,$4) ON CONFLICT(academic_year_id,name) DO UPDATE SET name=excluded.name RETURNING id",
            [year, name, begin, finish],
          )
        ).rows[0].id;
        for (const classId of classes)
          for (const subject of subjectIds)
            await c.query(
              "INSERT INTO class_subjects(class_id,semester_id,subject_id) VALUES($1,$2,$3) ON CONFLICT DO NOTHING",
              [classId, semester, subject],
            );
        periods.push({ year, semester, classes, begin });
      }
    }
    const extras = [];
    for (const name of [
      "Pramuka",
      "Paskibra",
      "Basket",
      "Paduan Suara",
      "Karya Ilmiah Remaja",
    ])
      extras.push(
        (
          await c.query(
            "INSERT INTO extracurriculars(name) VALUES($1) ON CONFLICT(name) DO UPDATE SET name=excluded.name RETURNING id",
            [name],
          )
        ).rows[0].id,
      );
    for (let i = 0; i < studentCount; i++) {
      const scenario = i % 10;
      const existing = existingStudents[i];
      if (existing && (i < 20 || scenario < 8)) continue;
      let student = existing?.id;
      if (!existing) {
        const nis = String(firstNis + i);
        const surname =
          surnames[(i + Math.floor(i / firstNames.length)) % surnames.length];
        const name = `${firstNames[i % firstNames.length]} ${surname} (Dummy)`;
        student = (
          await c.query(
            "INSERT INTO students(nis,nisn,name,gender,parent_name) VALUES($1,$2,$3,$4,$5) RETURNING id",
            [
              nis,
              `009900${String(i + 1).padStart(4, "0")}`,
              name,
              i % 2 ? "P" : "L",
              `Orang Tua Dummy ${i + 1}`,
            ],
          )
        ).rows[0].id;
        await c.query(
          "INSERT INTO users(username,name,role,student_id,password_hash,temporary_expires_at) VALUES($1,$2,'student',$3,$4,now()+interval '24 hours')",
          [nis, name, student, await hashPassword(password)],
        );
      }
      for (let p = 0; p < periods.length; p++) {
        if (existing && p !== 2) continue;
        const period = periods[p];
        const group = Math.floor(i / 10) % period.classes.length;
        if (!existing)
          await c.query(
            "INSERT INTO enrollments(student_id,semester_id,class_id) VALUES($1,$2,$3)",
            [student, period.semester, period.classes[group]],
          );
        for (let s = 0; s < subjectIds.length; s++) {
          const legacyMissingGrade = p === 2 && scenario === 9 && s === 9;
          if (
            (legacyMissingGrade && i < 20) ||
            (existing && !legacyMissingGrade)
          )
            continue;
          const base =
            scenario < 4 ? 84 : scenario < 6 ? 74 : scenario < 8 ? 62 : 82;
          const score = Math.min(100, base + ((i + s * 2) % 7) + p);
          await c.query(
            "INSERT INTO report_grades(student_id,semester_id,subject_id,score) VALUES($1,$2,$3,$4) ON CONFLICT (student_id,semester_id,subject_id) DO NOTHING",
            [student, period.semester, subjectIds[s], score],
          );
        }
        const legacyMissingAttendance = p === 2 && scenario === 8;
        if (
          (legacyMissingAttendance && i < 20) ||
          (existing && !legacyMissingAttendance)
        )
          continue;
        for (let m = 0; m < 3; m++) {
          const month = new Date(`${period.begin}T00:00:00Z`);
          month.setUTCMonth(month.getUTCMonth() + m);
          const hadir =
            scenario < 4 ? 19 : scenario < 6 ? 16 : scenario < 8 ? 13 : 19;
          await c.query(
            "INSERT INTO attendance_monthly(student_id,semester_id,month,total_days,hadir,izin,sakit,alpa) VALUES($1,$2,$3,20,$4,1,0,$5) ON CONFLICT (student_id,semester_id,month) DO NOTHING",
            [
              student,
              period.semester,
              month.toISOString().slice(0, 10),
              hadir,
              19 - hadir,
            ],
          );
        }
      }
      if (existing) continue;
      await c.query(
        "INSERT INTO extracurricular_memberships(student_id,extracurricular_id,academic_year_id,role,status) VALUES($1,$2,$3,$4,'Aktif')",
        [
          student,
          extras[i % 5],
          periods[2].year,
          i % 10 === 0 ? "Ketua" : "Anggota",
        ],
      );
      if (i < 20)
        await c.query(
          "INSERT INTO achievements(student_id,type,title,category,level,rank,organizer,date) VALUES($1,$2,$3,$4,$5,$6,$7,$8)",
          [
            student,
            i % 2 ? "non-academic" : "academic",
            i % 2
              ? "Lomba basket antarkelas (Dummy)"
              : "Olimpiade matematika (Dummy)",
            i % 2 ? "olahraga" : "olimpiade",
            "Sekolah",
            `Juara ${(i % 3) + 1}`,
            "Kegiatan simulasi sekolah",
            "2026-09-15",
          ],
        );
    }
    if (!upgrade)
      await c.query(
        "INSERT INTO users(username,name,role,password_hash,temporary_expires_at) VALUES('guru_dummy','Guru Dummy','teacher',$1,now()+interval '24 hours')",
        [await hashPassword(password)],
      );
    await c.query("UPDATE data_revision SET revision=revision+1 WHERE id=1");
    await audit(c, null, marker, "students", null, {
      students: studentCount,
      semesters: 3,
      subjects: 10,
      synthetic: true,
    });
    const accountsFile = upgrade
      ? ".local/dummy-accounts-51-400.json"
      : ".local/dummy-accounts.json";
    await mkdir(".local", { recursive: true });
    await writeFile(
      accountsFile,
      JSON.stringify(
        {
          student_usernames: `${firstNis + existingStudents.length} sampai ${firstNis + studentCount - 1}`,
          ...(!upgrade && { teacher_username: "guru_dummy" }),
          temporary_password: password,
          expires_in: "24 jam",
          must_change_password: true,
        },
        null,
        2,
      ),
      { mode: 0o600 },
    );
    return { existing: false, accountsFile };
  });
  console.log(
    result.existing
      ? "Fixture sudah tersedia; data dan kata sandi tidak diubah."
      : `${studentCount} siswa dummy tersedia. Akses akun baru tersimpan di ${result.accountsFile}.`,
  );
  console.log(
    JSON.stringify(
      (
        await db.query(
          "SELECT s.name,y.name AS year,m.status,count(*)::int AS students FROM student_metrics m JOIN semesters s ON s.id=m.semester_id JOIN academic_years y ON y.id=s.academic_year_id GROUP BY s.starts_on,s.name,y.name,m.status ORDER BY s.starts_on,m.status",
        )
      ).rows,
    ),
  );
} finally {
  await db.end();
}
