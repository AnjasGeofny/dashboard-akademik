import "../src/config.js";
import { createPool } from "../src/db/pool.js";
import { hashPassword } from "../src/modules/auth/crypto.js";
const url = new URL(process.env.DATABASE_URL);
if (
  !url.pathname.endsWith("_test") ||
  process.env.ALLOW_SYNTHETIC_SEED !== "true"
)
  throw new Error(
    "Seed hanya untuk database berakhiran _test dengan ALLOW_SYNTHETIC_SEED=true.",
  );
const db = createPool(url.href);
try {
  const hash = await hashPassword("Pengujian SIMONAKA 2026!");
  const student = (
    await db.query(
      "INSERT INTO students(nis,name,gender) VALUES('00123','Siswa Uji','L') ON CONFLICT(nis) DO UPDATE SET name=excluded.name RETURNING id",
    )
  ).rows[0].id;
  for (const [username, role, sid] of [
    ["admin_uji", "management", null],
    ["guru_uji", "teacher", null],
    ["00123", "student", student],
  ])
    await db.query(
      "INSERT INTO users(username,name,password_hash,role,student_id,must_change_password) VALUES($1,$1,$2,$3,$4,false) ON CONFLICT(username) DO UPDATE SET password_hash=excluded.password_hash,mfa_enabled=false,mfa_secret=NULL,mfa_last_step=-1,must_change_password=false,auth_version=users.auth_version+1",
      [username, hash, role, sid],
    );
  await db.query(
    "DELETE FROM recovery_codes WHERE user_id IN (SELECT id FROM users WHERE username='admin_uji')",
  );
  await db.query(
    "DELETE FROM extracurricular_memberships WHERE student_id=$1",
    [student],
  );
  await db.query(
    "INSERT INTO extracurriculars(name) SELECT 'Pramuka' WHERE NOT EXISTS(SELECT 1 FROM extracurriculars WHERE name='Pramuka')",
  );
  const year = (
    await db.query(
      "INSERT INTO academic_years(name,starts_on,ends_on) VALUES('2025/2026','2025-07-01','2026-06-30') ON CONFLICT(name) DO UPDATE SET name=excluded.name RETURNING id",
    )
  ).rows[0].id;
  for (const [name, start, end] of [
    ["ganjil", "2025-07-01", "2025-12-31"],
    ["genap", "2026-01-01", "2026-06-30"],
  ])
    await db.query(
      "INSERT INTO semesters(academic_year_id,name,starts_on,ends_on) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING",
      [year, name, start, end],
    );
  const semester = (
    await db.query(
      "SELECT id FROM semesters WHERE academic_year_id=$1 AND name='ganjil'",
      [year],
    )
  ).rows[0].id;
  const klass = (
    await db.query(
      "INSERT INTO classes(academic_year_id,code,name,grade_level) VALUES($1,'X-1','X-1',10) ON CONFLICT(academic_year_id,code) DO UPDATE SET name=excluded.name RETURNING id",
      [year],
    )
  ).rows[0].id;
  await db.query(
    "INSERT INTO enrollments(student_id,semester_id,class_id) VALUES($1,$2,$3) ON CONFLICT DO NOTHING",
    [student, semester, klass],
  );
  const subject = (
    await db.query(
      "INSERT INTO subjects(code,name) VALUES('MAT',$1) ON CONFLICT(code) DO UPDATE SET name=excluded.name RETURNING id",
      ["Matematika <img src=x onerror=alert(1)>"],
    )
  ).rows[0].id;
  await db.query(
    "INSERT INTO class_subjects(class_id,semester_id,subject_id) VALUES($1,$2,$3) ON CONFLICT DO NOTHING",
    [klass, semester, subject],
  );
  await db.query(
    "INSERT INTO report_grades(student_id,semester_id,subject_id,score) VALUES($1,$2,$3,85) ON CONFLICT DO NOTHING",
    [student, semester, subject],
  );
  await db.query(
    "INSERT INTO attendance_monthly(student_id,semester_id,month,total_days,hadir,izin,sakit,alpa) VALUES($1,$2,'2025-07-01',20,19,1,0,0) ON CONFLICT DO NOTHING",
    [student, semester],
  );
  await db.query("UPDATE data_revision SET revision=revision+1 WHERE id=1");
  console.log(
    "Data sintetis siap. Akun pengujian tercantum dalam skrip, jangan gunakan pada produksi.",
  );
} finally {
  await db.end();
}
