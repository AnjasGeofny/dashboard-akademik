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
const marker = "local_demo_50_v1";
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
    if ((await c.query("SELECT 1 FROM students LIMIT 1")).rowCount)
      throw new Error(
        "Seed pertama hanya untuk database tanpa siswa agar tidak mencampur data sekolah dengan fixture.",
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
      for (let group = 0; group < 5; group++) {
        const level =
          yearName === "2026/2027"
            ? [10, 10, 11, 11, 12][group]
            : [10, 10, 10, 10, 11][group];
        const code =
          yearName === "2026/2027"
            ? ["X-1", "X-2", "XI-1", "XI-2", "XII-1"][group]
            : ["X-1", "X-2", "X-3", "X-4", "XI-1"][group];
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
    for (let i = 0; i < 50; i++) {
      const nis = String(20260001 + i),
        name = `${firstNames[i]} ${surnames[i % 10]} (Dummy)`;
      const student = (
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
      for (let p = 0; p < periods.length; p++) {
        const period = periods[p],
          group = Math.floor(i / 10),
          scenario = i % 10;
        await c.query(
          "INSERT INTO enrollments(student_id,semester_id,class_id) VALUES($1,$2,$3)",
          [student, period.semester, period.classes[group]],
        );
        for (let s = 0; s < subjectIds.length; s++) {
          if (p === 2 && scenario === 9 && s === 9) continue;
          const base =
            scenario < 4 ? 84 : scenario < 6 ? 74 : scenario < 8 ? 62 : 82;
          const score = Math.min(100, base + ((i + s * 2) % 7) + p);
          await c.query(
            "INSERT INTO report_grades(student_id,semester_id,subject_id,score) VALUES($1,$2,$3,$4)",
            [student, period.semester, subjectIds[s], score],
          );
        }
        if (p === 2 && scenario === 8) continue;
        for (let m = 0; m < 3; m++) {
          const month = new Date(`${period.begin}T00:00:00Z`);
          month.setUTCMonth(month.getUTCMonth() + m);
          const hadir =
            scenario < 4 ? 19 : scenario < 6 ? 16 : scenario < 8 ? 13 : 19;
          await c.query(
            "INSERT INTO attendance_monthly(student_id,semester_id,month,total_days,hadir,izin,sakit,alpa) VALUES($1,$2,$3,20,$4,1,0,$5)",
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
    await c.query(
      "INSERT INTO users(username,name,role,password_hash,temporary_expires_at) VALUES('guru_dummy','Guru Dummy','teacher',$1,now()+interval '24 hours')",
      [await hashPassword(password)],
    );
    await c.query("UPDATE data_revision SET revision=revision+1 WHERE id=1");
    await audit(c, null, marker, "students", null, {
      students: 50,
      semesters: 3,
      subjects: 10,
      synthetic: true,
    });
    return { existing: false };
  });
  if (!result.existing) {
    await mkdir(".local", { recursive: true });
    await writeFile(
      ".local/dummy-accounts.json",
      JSON.stringify(
        {
          student_usernames: "20260001 sampai 20260050",
          teacher_username: "guru_dummy",
          temporary_password: password,
          expires_in: "24 jam",
          must_change_password: true,
        },
        null,
        2,
      ),
      { mode: 0o600 },
    );
  }
  console.log(
    result.existing
      ? "Fixture sudah tersedia; data dan kata sandi tidak diubah."
      : "50 siswa dummy berhasil dibuat. Akses akun sementara tersimpan di .local/dummy-accounts.json.",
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
