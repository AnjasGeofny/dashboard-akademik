import "../src/config.js";
import { performance } from "node:perf_hooks";
import { createPool } from "../src/db/pool.js";
import { createApp } from "../src/app.js";
import { hashPassword, token, digest } from "../src/modules/auth/crypto.js";
import { randomBytes } from "node:crypto";
const url = new URL(process.env.DATABASE_URL);
if (
  !url.pathname.endsWith("_test") ||
  process.env.ALLOW_SYNTHETIC_SEED !== "true"
)
  throw new Error("Uji beban hanya pada database _test.");
const db = createPool(url.href);
let server;
try {
  const seeded = (await db.query("SELECT 1 FROM students LIMIT 1")).rowCount;
  if (seeded && process.env.LOAD_SEED !== "false")
    throw new Error(
      "Database uji beban harus kosong atau LOAD_SEED=false untuk pengulangan.",
    );
  if (!seeded) {
    await db.query(
      `INSERT INTO students(nis,name,gender) SELECT lpad(n::text,8,'0'),'Siswa sintetis '||n,CASE WHEN n%2=0 THEN 'P' ELSE 'L' END FROM generate_series(1,1500)n`,
    );
    await db.query(
      `INSERT INTO academic_years(name,starts_on,ends_on) SELECT y||'/'||(y+1),make_date(y,7,1),make_date(y+1,6,30) FROM generate_series(2023,2025)y`,
    );
    await db.query(
      `INSERT INTO semesters(academic_year_id,name,starts_on,ends_on) SELECT id,'ganjil',starts_on,make_date(extract(year FROM starts_on)::int,12,31) FROM academic_years UNION ALL SELECT id,'genap',make_date(extract(year FROM ends_on)::int,1,1),ends_on FROM academic_years`,
    );
    await db.query(
      `INSERT INTO classes(academic_year_id,code,name,grade_level) SELECT y.id,'X-'||n,'X-'||n,10 FROM academic_years y CROSS JOIN generate_series(1,50)n`,
    );
    await db.query(
      `INSERT INTO enrollments(student_id,semester_id,class_id) SELECT st.id,s.id,c.id FROM students st CROSS JOIN semesters s JOIN classes c ON c.academic_year_id=s.academic_year_id WHERE c.code='X-'||(((st.nis::int-1)/30)+1)`,
    );
    await db.query(
      `INSERT INTO subjects(code,name) SELECT 'M'||n,'Mapel '||n FROM generate_series(1,20)n`,
    );
    await db.query(
      `INSERT INTO class_subjects(class_id,semester_id,subject_id) SELECT c.id,s.id,su.id FROM classes c JOIN semesters s ON s.academic_year_id=c.academic_year_id CROSS JOIN subjects su`,
    );
    await db.query("SET statement_timeout='120s'");
    await db.query(
      `INSERT INTO report_grades(student_id,semester_id,subject_id,score) SELECT e.student_id,e.semester_id,s.id,60+(random()*40)::int FROM enrollments e CROSS JOIN subjects s`,
    );
    await db.query(
      `INSERT INTO attendance_monthly(student_id,semester_id,month,total_days,hadir,izin,sakit,alpa) SELECT e.student_id,e.semester_id,date_trunc('month',s.starts_on)::date,20,19,1,0,0 FROM enrollments e JOIN semesters s ON s.id=e.semester_id`,
    );
  }
  await db.query("ANALYZE");
  const user = (
    await db.query(
      "INSERT INTO users(username,name,role,password_hash,must_change_password) VALUES('load_teacher','Guru uji beban','teacher',$1,false) ON CONFLICT(username) DO UPDATE SET active=true RETURNING id",
      [await hashPassword(token())],
    )
  ).rows[0];
  const config = {
    production: false,
    origin: "http://127.0.0.1",
    key: randomBytes(32),
    trustProxy: false,
    allowImports: true,
  };
  server = createApp(db, config).listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  const base = `http://127.0.0.1:${server.address().port}/api/v1`;
  const semester = (
    await db.query("SELECT id FROM semesters ORDER BY starts_on DESC LIMIT 1")
  ).rows[0].id;
  const durations = [],
    statuses = [];
  await Promise.all(
    Array.from({ length: 100 }, async () => {
      const raw = token();
      await db.query(
        "INSERT INTO sessions(token_hash,user_id,csrf_token,stage,auth_version,expires_at) VALUES($1,$2,$3,'full',1,now()+interval '1 hour')",
        [digest(raw), user.id, token()],
      );
      for (const endpoint of ["overview", "students", "subjects"]) {
        const start = performance.now();
        const r = await fetch(
          `${base}/analytics/${endpoint}?semester_id=${semester}`,
          { headers: { Cookie: `simonaka_session=${raw}` } },
        );
        await r.arrayBuffer();
        durations.push(performance.now() - start);
        statuses.push(r.status);
      }
    }),
  );
  durations.sort((a, b) => a - b);
  const p95 = durations[Math.ceil(durations.length * 0.95) - 1];
  console.log(
    JSON.stringify({
      students: 1500,
      semesters: 6,
      subjects: 20,
      concurrent_users: 100,
      requests: durations.length,
      failures: statuses.filter((s) => s !== 200).length,
      p95_ms: Math.round(p95),
      target_met: p95 < 2000 && statuses.every((s) => s === 200),
    }),
  );
} finally {
  if (server) await new Promise((r) => server.close(r));
  await db.end();
}
