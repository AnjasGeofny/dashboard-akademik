import ExcelJS from "exceljs";
import { PDFDocument } from "pdf-lib";
import { workbookTemplate } from "../src/modules/imports/workbook.js";
import { removeQueuedFiles } from "../src/modules/academic/deletion.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import pg from "pg";
import { readFile, readdir } from "node:fs/promises";
import { randomBytes, randomUUID } from "node:crypto";
import request from "supertest";
import { createApp } from "../src/app.js";
import { createPool } from "../src/db/pool.js";
import { hashPassword } from "../src/modules/auth/crypto.js";
const url = process.env.TEST_DATABASE_URL;
test(
  "Integrasi PostgreSQL: akses, akun, impor, analitik, dan sesi",
  { skip: !url },
  async (t) => {
    const admin = new pg.Client({ connectionString: url });
    await admin.connect();
    const dbName = `simonaka_test_${process.pid}`,
      role = `simonaka_test_role_${process.pid}`,
      rolePassword = randomBytes(24).toString("hex");
    await admin.query(`CREATE DATABASE ${dbName}`);
    await admin.query(`CREATE ROLE ${role} LOGIN PASSWORD '${rolePassword}'`);
    const target = new URL(url);
    target.pathname = `/${dbName}`;
    const owner = createPool(target.href);
    let db;
    try {
      const password = "kata sandi integrasi panjang";
      const hash = await hashPassword(password);
      for (const name of (
        await readdir(new URL("../migrations/", import.meta.url))
      )
        .filter((n) => n.endsWith(".sql"))
        .sort()) {
        if (name === "010_remove_authenticator.sql") {
          await owner.query(
            "INSERT INTO users(username,name,role,password_hash,must_change_password,mfa_enabled,mfa_secret) VALUES('admin','Admin','management',$1,false,true,'contoh-lama')",
            [hash],
          );
          await owner.query(
            "INSERT INTO sessions(token_hash,csrf_token,user_id,stage,expires_at) SELECT 'tertunda','uji',id,'mfa',now()+interval '5 minutes' FROM users WHERE username='admin'",
          );
        }
        await owner.query(
          await readFile(
            new URL(`../migrations/${name}`, import.meta.url),
            "utf8",
          ),
        );
      }
      await owner.query(
        `GRANT USAGE ON SCHEMA app TO ${role}; GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA app TO ${role}; GRANT USAGE,SELECT ON ALL SEQUENCES IN SCHEMA app TO ${role}; REVOKE UPDATE,DELETE,TRUNCATE ON app.audit_logs FROM ${role}`,
      );
      target.username = role;
      target.password = rolePassword;
      db = createPool(target.href);
      const config = {
        production: false,
        origin: "http://localhost:5173",
        trustProxy: false,
        cspReportOnly: false,
        allowImports: true,
        importAccountsKey: randomBytes(32),
        limits: { write: 200, upload: 20 },
      };
      let signs = 0;
      config.storage = {
        origin: "https://storage.example.test",
        put: async (_key, bytes, mime) => {
          assert.equal(mime, "application/pdf");
          assert.ok(bytes.length);
        },
        remove: async () => {},
        sign: async (key) => {
          signs++;
          return "https://storage.example.test/" + key + "?signature=test";
        },
      };
      const app = createApp(db, config);
      const s1 = (
        await owner.query(
          "INSERT INTO students(nis,name,gender) VALUES('00123','Siswa A','L') RETURNING id",
        )
      ).rows[0].id;
      const s2 = (
        await owner.query(
          "INSERT INTO students(nis,name,gender) VALUES('00124','Siswa B','P') RETURNING id",
        )
      ).rows[0].id;
      const users = {
        admin: (await owner.query("SELECT id FROM users WHERE username='admin'")).rows[0].id,
      };
      for (const [username, roleName, student] of [
        ["guru", "teacher", null],
        ["00123", "student", s1],
        ["00124", "student", s2],
      ])
        users[username] = (
          await owner.query(
            "INSERT INTO users(username,name,role,student_id,password_hash,must_change_password) VALUES($1,$1,$2,$3,$4,false) RETURNING id",
            [username, roleName, student, hash],
          )
        ).rows[0].id;
      const year = (
        await owner.query(
          "INSERT INTO academic_years(name,starts_on,ends_on) VALUES('2025/2026','2025-07-01','2026-06-30') RETURNING id",
        )
      ).rows[0].id;
      const semester = (
        await owner.query(
          "INSERT INTO semesters(academic_year_id,name,starts_on,ends_on) VALUES($1,'ganjil','2025-07-01','2025-12-31') RETURNING id",
          [year],
        )
      ).rows[0].id;
      const next = (
        await owner.query(
          "INSERT INTO semesters(academic_year_id,name,starts_on,ends_on) VALUES($1,'genap','2026-01-01','2026-06-30') RETURNING id",
          [year],
        )
      ).rows[0].id;
      const klass = (
        await owner.query(
          "INSERT INTO classes(academic_year_id,code,name,grade_level) VALUES($1,'X-1','X-1',10) RETURNING id",
          [year],
        )
      ).rows[0].id;
      const subject = (
        await owner.query(
          "INSERT INTO subjects(code,name) VALUES('MAT','Matematika') RETURNING id",
        )
      ).rows[0].id;
      for (const s of [s1, s2])
        await owner.query(
          "INSERT INTO enrollments(student_id,semester_id,class_id) VALUES($1,$2,$3)",
          [s, semester, klass],
        );
      await owner.query(
        "INSERT INTO class_subjects(class_id,semester_id,subject_id) VALUES($1,$2,$3)",
        [klass, semester, subject],
      );
      function client() {
        const agent = request.agent(app);
        let csrf;
        return {
          agent,
          get: (path) => agent.get(`/api/v1${path}`),
          post: (path, body) =>
            agent
              .post(`/api/v1${path}`)
              .set("Origin", config.origin)
              .set("X-CSRF-Token", csrf || "")
              .send(body),
          setCsrf: (v) => (csrf = v),
          csrf: () => csrf,
        };
      }
      async function login(c, name, secret = password) {
        let r = await c.get("/auth/csrf");
        c.setCsrf(r.body.csrf_token);
        r = await c.post("/auth/login", { username: name, password: secret });
        assert.equal(r.status, 200, JSON.stringify(r.body));
        c.setCsrf(r.body.csrf_token);
        return r;
      }
      const manager = client(),
        teacher = client(),
        student = client();
      await t.test("Pengelola lama masuk dengan kata sandi dan mengonfirmasi tindakan akun", async () => {
        assert.equal((await owner.query("SELECT 1 FROM sessions WHERE token_hash='tertunda'")).rowCount, 0);
        const r = await login(manager, "admin");
        assert.equal(r.body.stage, "full");
        assert.equal(r.body.user.role, "management");
        assert.equal((await manager.get("/students")).status, 200);
        assert.equal((await manager.post("/users", {})).body.error.code, "REAUTH_REQUIRED");
        const wrong = await manager.post("/auth/reauthenticate", { password: "keliru" });
        assert.equal(wrong.status, 401);
        assert.equal((await manager.post("/users", {})).body.error.code, "REAUTH_REQUIRED");
        const confirmed = await manager.post("/auth/reauthenticate", { password });
        assert.equal(confirmed.status, 200);
        assert.equal(confirmed.body.valid_for_ms, 300000);
      });
      await t.test(
        "Guru read-only dan siswa tidak membaca milik siswa lain",
        async () => {
          await login(teacher, "guru");
          await login(student, "00123");
          assert.equal(
            (
              await teacher.post("/subjects", {
                code: "X",
                name: "X",
                category: "X",
              })
            ).status,
            403,
          );
          assert.equal((await student.get(`/students/${s2}`)).status, 404);
          assert.equal(
            (
              await student.get(
                `/analytics/students/${s2}?semester_id=${semester}`,
              )
            ).status,
            404,
          );
          assert.equal(
            (await student.get(`/document-links?student_id=${s2}`)).status,
            404,
          );
          const rows = (await student.get("/students")).body.data;
          assert.equal(rows.length, 1);
          assert.equal(rows[0].id, s1);
          assert.equal((await student.get("/audit-logs")).status, 403);
        },
      );
      await t.test(
        "Kategori akun, identitas siswa, dan koreksi nama staf",
        async () => {
          const list = async (path) =>
            (await manager.get("/users?" + path)).body;
          const filtered = await list(
            "role=student&search=0012&limit=1&page=2",
          );
          assert.equal(filtered.total, 2);
          assert.deepEqual(
            filtered.data.map((r) => r.username),
            ["00124"],
          );
          assert.equal((await list("role=teacher&search=0012")).total, 0);
          assert.equal((await manager.get("/users?role=admin")).status, 400);
          assert.equal((await teacher.get("/users?role=teacher")).status, 403);
          assert.equal((await student.get("/users")).status, 403);
          const patch = (id, body) =>
            manager.agent
              .patch("/api/v1/users/" + id)
              .set("Origin", config.origin)
              .set("X-CSRF-Token", manager.csrf())
              .send(body);
          assert.equal(
            (await patch(users.guru, { name: "Guru Matematika" })).status,
            200,
          );
          assert.equal(
            (await teacher.get("/auth/me")).body.user.name,
            "Guru Matematika",
          );
          assert.equal((await list("role=teacher&search=Matematika")).total, 1);
          assert.equal(
            (await patch(users["00123"], { name: "Gabung" })).status,
            400,
          );
          assert.equal(
            (await patch(users.admin, { active: false })).status,
            400,
          );
          const archived = (
            await db.query(
              "INSERT INTO students(nis,name,gender) VALUES('000987','Siswa Contoh','P') RETURNING id",
            )
          ).rows[0];
          assert.equal(
            (await manager.get("/students?search=000987")).body.data[0].id,
            archived.id,
          );
          const created = await manager.post("/users", {
            role: "student",
            student_id: archived.id,
          });
          assert.equal(created.status, 201);
          assert.equal(created.body.data.username, "000987");
          await db.query(
            "UPDATE students SET name='Siswa Setelah Koreksi' WHERE id=$1",
            [archived.id],
          );
          assert.equal(
            (await list("role=student&search=Setelah")).data[0].name,
            "Siswa Setelah Koreksi",
          );
        },
      );
      await t.test(
        "Pemilih dokumen memisahkan kelas aktif, alumni, pencarian dan akses siswa",
        async () => {
          const a = (
            await owner.query(
              "INSERT INTO students(nis,name,gender,status,graduation_year) VALUES('09001','Alumni Uji','L','graduated',2025),('09002','Alumni Tanpa Tahun','P','graduated',NULL),('09003','Nonaktif Uji','L','inactive',NULL) RETURNING id",
            )
          ).rows;
          try {
            assert.equal(
              (
                await student.get(
                  `/document-roster/groups?mode=active&semester_id=${semester}`,
                )
              ).status,
              403,
            );
            assert.equal(
              (
                await student.get(
                  "/document-roster?mode=graduated&graduation_year=2025",
                )
              ).status,
              403,
            );
            const groups = await teacher.get(
              `/document-roster/groups?mode=active&semester_id=${semester}`,
            );
            assert.equal(groups.body.data[0].total, 2);
            assert.equal(groups.body.data[0].class_id, klass);
            assert.equal(groups.body.data[0].grade_level, 10);
            const grads = await teacher.get(
              "/document-roster/groups?mode=graduated",
            );
            assert.deepEqual(grads.body.data, [
              { graduation_year: 2025, total: 1 },
              { graduation_year: null, total: 1 },
            ]);
            const active = await teacher.get(
              `/document-roster?mode=active&semester_id=${semester}&class_id=${klass}&search=00124&sort=nis&order=desc`,
            );
            assert.equal(active.body.total, 1);
            assert.equal(active.body.data[0].id, s2);
            const nextRoster = await teacher.get(
              `/document-roster?mode=active&semester_id=${next}&class_id=${klass}`,
            );
            assert.equal(nextRoster.body.total, 0);
            const alumni = await teacher.get(
              "/document-roster?mode=graduated&graduation_year=unknown",
            );
            assert.equal(alumni.body.total, 1);
            assert.equal(alumni.body.data[0].name, "Alumni Tanpa Tahun");
            assert.equal(
              (
                await teacher.get(
                  "/document-roster?mode=graduated&graduation_year=2025&search=%27%20OR%201=1--",
                )
              ).body.total,
              0,
            );
            assert.equal(
              (
                await teacher.get(
                  "/document-roster?mode=graduated&graduation_year=2025&sort=name;DROP",
                )
              ).status,
              400,
            );
          } finally {
            await owner.query("DELETE FROM students WHERE id=ANY($1::uuid[])", [
              a.map((s) => s.id),
            ]);
          }
        },
      );
      await t.test("Pengelola baru wajib mengganti kata sandi sementara sebelum mendapat akses", async () => {
        const created = await manager.post("/users", {
          username: "pengelola-baru", name: "Pengelola Baru", role: "management",
        });
        assert.equal(created.status, 201);
        const account = client();
        const temporary = created.body.temporary_password;
        assert.equal((await login(account, "pengelola-baru", temporary)).body.stage, "password");
        assert.equal((await account.get("/students")).status, 401);
        assert.equal((await account.post("/auth/reauthenticate", { password: temporary })).status, 401);
        assert.equal((await account.post("/auth/change-password", {
          current_password: temporary, password,
        })).status, 200);
        assert.equal((await login(account, "pengelola-baru")).body.stage, "full");
      });
      await t.test(
        "Berkas privat memeriksa pemilik sebelum menandatangani URL",
        async () => {
          const file = (
            await owner.query(
              "INSERT INTO files(student_id,object_path,name,mime,size) VALUES($1,'test.pdf','uji.pdf','application/pdf',100) RETURNING id",
              [s2],
            )
          ).rows[0].id;
          const data = {
            student_id: s2,
            type: "academic",
            title: "Prestasi Uji",
            category: "olimpiade",
            level: "Sekolah",
            rank: "1",
            date: "2025-08-01",
            file_id: file,
          };
          const record = await manager.post("/achievements", data);
          assert.equal(record.status, 201, JSON.stringify(record.body));
          const counts = await teacher.get(
            `/achievements/summary?student_id=${s2}`,
          );
          assert.deepEqual(counts.body.summary, {
            total: 1,
            academic: 1,
            non_academic: 0,
          });
          assert.deepEqual(counts.body.categories, [
            { type: "academic", category: "olimpiade", total: 1 },
          ]);
          assert.equal(
            (await student.get(`/achievements/summary?student_id=${s2}`))
              .status,
            404,
          );
          assert.equal(
            (
              await teacher.get(
                `/achievements?student_id=${s2}&category=olimpiade&type=academic`,
              )
            ).body.total,
            1,
          );
          assert.equal(
            (
              await teacher.get(
                `/achievements?student_id=${s2}&category=olahraga`,
              )
            ).body.total,
            0,
          );
          assert.equal((await student.get(`/files/${file}/url`)).status, 404);
          assert.equal(signs, 0);
          const permitted = await teacher.get(`/files/${file}/url`);
          assert.equal(permitted.status, 200, JSON.stringify(permitted.body));
          assert.equal(permitted.body.expires_in, 300);
          assert.ok(permitted.body.url.startsWith("https://storage.example.test/"));
          const removed = await manager.agent
            .delete(`/api/v1/achievements/${record.body.data.id}`)
            .set("Origin", config.origin)
            .set("X-CSRF-Token", manager.csrf());
          assert.equal(removed.status, 200);
          assert.equal((await teacher.get(`/files/${file}/url`)).status, 404);
          assert.equal(signs, 1);
          const doc = await manager.post("/document-links", {
            student_id: s2,
            type: "tka",
            url: "https://drive.google.com/file/d/1234567890/view",
          });
          assert.equal(doc.status, 201);
          assert.equal(
            (
              await teacher.get(
                `/document-links/${doc.body.data.id}/open?download=true`,
              )
            ).body.url,
            "https://drive.google.com/uc?export=download&id=1234567890",
          );
          assert.equal(
            (
              await student.get(
                `/document-links/${doc.body.data.id}/open?download=true`,
              )
            ).status,
            404,
          );
          assert.equal(
            (await student.get(`/document-links/${doc.body.data.id}/open`))
              .status,
            404,
          );
        },
      );
      await t.test(
        "CSRF, field tambahan, parameter SQL, dan audit append-only",
        async () => {
          assert.equal(
            (await manager.agent.post("/api/v1/subjects").send({})).status,
            403,
          );
          assert.equal(
            (
              await manager.agent
                .post("/api/v1/subjects")
                .set("Origin", "https://evil.invalid")
                .set("X-CSRF-Token", manager.csrf())
                .send({})
            ).status,
            403,
          );
          assert.equal(
            (
              await manager.post("/subjects", {
                code: "X",
                name: "X",
                category: "X",
                role: "management",
              })
            ).status,
            400,
          );
          assert.equal(
            (
              await manager.get(
                "/students?search=" + encodeURIComponent("' OR 1=1 --"),
              )
            ).body.data.length,
            0,
          );
          await assert.rejects(
            db.query("DELETE FROM audit_logs"),
            (e) => e.code === "42501",
          );
        },
      );
      async function upload(csv) {
        const r = await manager.agent
          .post("/api/v1/imports/grades")
          .set("Origin", config.origin)
          .set("X-CSRF-Token", manager.csrf())
          .attach("file", Buffer.from(csv), {
            filename: "grades.csv",
            contentType: "text/csv",
          });
        assert.equal(r.status, 201, JSON.stringify(r.body));
        return r.body.id;
      }
      const header = "nis,tahun_ajaran,semester,kode_kelas,kode_mapel,nilai\n";
      async function commit(batch, key = randomUUID()) {
        return manager.agent
          .post(`/api/v1/imports/${batch}/commit`)
          .set("Origin", config.origin)
          .set("X-CSRF-Token", manager.csrf())
          .set("Idempotency-Key", key)
          .send({});
      }
      await t.test(
        "File invalid tidak tersimpan; nol sah; commit idempoten",
        async () => {
          let batch = await upload(
            header +
              "00123,2025/2026,ganjil,X-1,MAT,85\n00124,2025/2026,ganjil,X-1,MAT,\n",
          );
          assert.equal(
            (await manager.get(`/imports/${batch}`)).body.batch.status,
            "invalid",
          );
          assert.equal((await commit(batch)).status, 409);
          assert.equal(
            (
              await owner.query(
                "SELECT count(*)::int AS count FROM report_grades",
              )
            ).rows[0].count,
            0,
          );
          batch = await upload(
            header +
              "00123,2025/2026,ganjil,X-1,MAT,85\n00124,2025/2026,ganjil,X-1,MAT,0\n",
          );
          const key = randomUUID();
          const [result, retry] = await Promise.all([
            commit(batch, key),
            commit(batch, key),
          ]);
          assert.equal(result.status, 200, JSON.stringify(result.body));
          assert.equal(retry.status, 200);
          assert.equal(
            (
              await owner.query(
                "SELECT count(*)::int AS count FROM report_grades",
              )
            ).rows[0].count,
            2,
          );
          assert.equal(
            (
              await owner.query(
                "SELECT score FROM report_grades WHERE student_id=$1",
                [s2],
              )
            ).rows[0].score,
            "0.00",
          );
        },
      );
      await t.test("Preview stale dan duplikasi file ditolak", async () => {
        const same = await upload(
          header + "00123,2025/2026,ganjil,X-1,MAT,85\n",
        );
        assert.equal(
          (await manager.get(`/imports/${same}`)).body.batch.result.unchanged,
          1,
        );
        const batch = await upload(
          header + "00123,2025/2026,ganjil,X-1,MAT,86\n",
        );
        await manager.post("/subjects", {
          code: "BIND",
          name: "Bahasa Indonesia",
          category: "Bahasa",
        });
        assert.equal((await commit(batch)).status, 409);
        const duplicate = await upload(
          header +
            "00123,2025/2026,ganjil,X-1,MAT,85\n00123,2025/2026,ganjil,X-1,MAT,86\n",
        );
        assert.equal(
          (await manager.get(`/imports/${duplicate}`)).body.batch.status,
          "invalid",
        );
      });
      await t.test(
        "Autentikasi ulang, reset kata sandi, dan peran akun tetap",
        async () => {
          await owner.query(
            "UPDATE sessions SET reauthenticated_at=now()-interval '6 minutes' WHERE csrf_token=$1",
            [manager.csrf()],
          );
          assert.equal(
            (await manager.post(`/users/${users["00124"]}/reset-password`))
              .status,
            403,
          );
          assert.equal(
            (
              await manager.post("/auth/reauthenticate", {
                password,
              })
            ).status,
            200,
          );
          const secondStudent = client();
          await login(secondStudent, "00124");
          const reset = await manager.post(
            `/users/${users["00124"]}/reset-password`,
          );
          assert.equal(reset.status, 200);
          assert.equal((await secondStudent.get("/students")).status, 401);
          assert.equal(
            (await login(secondStudent, "00124", reset.body.temporary_password))
              .body.stage,
            "password",
          );
          assert.equal((await secondStudent.get("/students")).status, 401);
          assert.equal(
            (
              await secondStudent.post("/auth/change-password", {
                current_password: reset.body.temporary_password,
                password: "kata sandi baru panjang sekali",
              })
            ).status,
            200,
          );
          assert.equal((await secondStudent.get("/students")).status, 401);
          await login(secondStudent, "00124", "kata sandi baru panjang sekali");
          assert.equal((await secondStudent.get("/students")).status, 200);
          assert.equal(
            (await manager.post(`/users/${users.admin}/reset-password`)).status,
            403,
          );
          const changed = await manager.agent
            .put(`/api/v1/users/${users["00124"]}/role`)
            .set("Origin", config.origin)
            .set("X-CSRF-Token", manager.csrf())
            .send({ role: "teacher", student_id: null });
          assert.equal(changed.status, 404);
          assert.equal((await secondStudent.get("/auth/me")).body.user.role, "student");
        },
      );
      await t.test(
        "Cookie produksi, batas gagal login, idle dan umur sesi",
        async () => {
          const production = createApp(db, { ...config, production: true });
          const csrf = await request(production).get("/api/v1/auth/csrf");
          assert.match(
            csrf.headers["set-cookie"][0],
            /^__Host-simonaka_session=/,
          );
          for (const attribute of [
            "HttpOnly",
            "Secure",
            "SameSite=Lax",
            "Path=/",
          ])
            assert.ok(csrf.headers["set-cookie"][0].includes(attribute));
          assert.ok(!csrf.headers["set-cookie"][0].includes("Domain="));
          const invalid = client();
          const token = await invalid.get("/auth/csrf");
          invalid.setCsrf(token.body.csrf_token);
          for (let i = 0; i < 5; i++)
            assert.equal(
              (
                await invalid.post("/auth/login", {
                  username: "missing",
                  password: "invalid",
                })
              ).status,
              401,
            );
          const limited = await invalid.post("/auth/login", {
            username: "missing",
            password: "invalid",
          });
          assert.equal(limited.status, 429);
          assert.ok(limited.headers["retry-after"]);
          const idle = client();
          await login(idle, "00123");
          await owner.query(
            "UPDATE sessions SET last_seen_at=now()-interval '31 minutes' WHERE csrf_token=$1",
            [idle.csrf()],
          );
          assert.equal((await idle.get("/students")).status, 401);
          await login(idle, "00123");
          await owner.query(
            "UPDATE sessions SET expires_at=now()-interval '1 second' WHERE csrf_token=$1",
            [idle.csrf()],
          );
          assert.equal((await idle.get("/students")).status, 401);
        },
      );
      await t.test(
        "Analitik null, rata-rata, rasio kehadiran, dan semester terkunci",
        async () => {
          let data = (
            await student.get(
              `/analytics/students/${s1}?semester_id=${semester}`,
            )
          ).body;
          assert.equal(data.summary.status, null);
          assert.deepEqual(data.series.map((s) => s.semester_id), [semester]);
          assert.deepEqual([...new Set(data.subject_series.map((s) => s.semester_id))], [semester]);
          assert.deepEqual((await student.get("/semesters")).body.data.map((s) => s.id), [semester]);
          assert.equal((await teacher.get("/semesters")).body.total, 2);
          await owner.query(
            "INSERT INTO attendance_monthly(student_id,semester_id,month,total_days,hadir,izin,sakit,alpa) VALUES($1,$2,'2025-07-01',20,19,1,0,0),($1,$2,'2025-08-01',10,8,0,1,1)",
            [s1, semester],
          );
          await owner.query(
            "UPDATE data_revision SET revision=revision+1 WHERE id=1",
          );
          data = (
            await student.get(
              `/analytics/students/${s1}?semester_id=${semester}`,
            )
          ).body;
          assert.equal(data.summary.average_score, 85);
          assert.equal(data.summary.attendance_percentage, 90);
          assert.deepEqual(data.attendance_summary, {
            total_days: 30,
            hadir: 27,
            izin: 1,
            sakit: 1,
            alpha: 1,
          });
          assert.equal(data.summary.status, "Baik");
          const overview = (
            await manager.get(`/analytics/overview?semester_id=${semester}`)
          ).body;
          assert.equal(overview.summary.average_score, 42.5);
          const filtered = await manager.get(
            `/analytics/students?semester_id=${semester}&status=Baik&sort=average_score&order=desc`,
          );
          assert.equal(filtered.body.total, 1);
          assert.equal(filtered.body.data[0].student_id, s1);
          const incomplete = await manager.get(
            `/analytics/students?semester_id=${semester}&status=incomplete`,
          );
          assert.equal(incomplete.body.total, 1);
          assert.equal(incomplete.body.data[0].student_id, s2);
          assert.equal(
            (
              await manager.get(
                `/analytics/students?semester_id=${semester}&status=attention`,
              )
            ).body.total,
            0,
          );
          assert.equal(
            (
              await manager.get(
                `/analytics/students?semester_id=${semester}&sort=name;DROP`,
              )
            ).status,
            400,
          );
          await assert.rejects(
            owner.query("UPDATE subjects SET code='REPLACED' WHERE id=$1", [
              subject,
            ]),
            (e) => e.code === "P0001",
          );
          await owner.query("UPDATE semesters SET locked=true WHERE id=$1", [
            semester,
          ]);
          await assert.rejects(
            owner.query(
              "UPDATE report_grades SET score=99 WHERE student_id=$1",
              [s1],
            ),
          );
        },
      );
      await t.test("Unduhan template terbatas pada akademik dan alumni", async () => {
        const list = await manager.get("/imports/templates");
        assert.equal(list.status, 200);
        assert.deepEqual(list.body.data.map((t) => t.id), ["academic", "alumni"]);
        for (const kind of ["grades", "attendance", "students", "enrollments", "subjects", "class-subjects"]) {
          assert.equal((await manager.get("/imports/templates/" + kind)).status, 404);
        }
        assert.equal((await manager.get("/imports/templates/academic?semester_id=" + next)).status, 200);
        for (const format of ["csv", "xlsx"]) {
          assert.equal((await manager.get("/imports/templates/alumni?format=" + format)).status, 200);
        }
      });
      await t.test(
        "Workbook 400 siswa, alumni arsip dan dokumen per NIS",
        async () => {
          const wb = new ExcelJS.Workbook();
          await workbookTemplate(wb, db, next);
          for (let i = 0; i < 400; i++) {
            const nis = String(1000 + i).padStart(6, "0");
            wb.getWorksheet("Siswa dan Kelas").addRow([
              nis,
              "Siswa " + i,
              "",
              "L",
              "",
              "X-1",
            ]);
            wb.getWorksheet("Nilai Rapor").addRow([
              nis,
              "MAT",
              i === 0 ? 0 : 85,
            ]);
            wb.getWorksheet("Kehadiran Semester").addRow([nis, 85, 3, 1, 1]);
          }
          async function send(kind, content, name) {
            const r = await manager.agent
              .post("/api/v1/imports/" + kind)
              .set("Origin", config.origin)
              .set("X-CSRF-Token", manager.csrf())
              .attach("file", Buffer.from(content), name);
            assert.equal(r.status, 201, JSON.stringify(r.body));
            return r.body.id;
          }
          const batch = await send(
            "academic",
            await wb.xlsx.writeBuffer(),
            "Akademik.xlsx",
          );
          const preview = (await manager.get("/imports/" + batch)).body.batch;
          assert.equal(preview.status, "ready");
          assert.equal(preview.result.new, 1200);
          assert.equal(
            (await db.query("SELECT 1 FROM students WHERE nis='001000'"))
              .rowCount,
            0,
          );
          const commitKey = randomUUID();
          const saved = await commit(batch, commitKey);
          assert.equal(saved.status, 200);
          assert.equal(saved.body.result.accounts_created, 400);
          const accounts = new ExcelJS.Workbook();
          await accounts.xlsx.load(
            Buffer.from(saved.body.accounts_xlsx, "base64"),
          );
          const issued = accounts.worksheets[0];
          assert.equal(issued.rowCount, 401);
          const passwords = new Set();
          for (let row = 2; row <= 401; row++) {
            const value = issued.getCell("C" + row).text;
            assert.match(value, /^smardha[A-Z2-9]{6}$/);
            passwords.add(value);
          }
          assert.equal(passwords.size, 400);
          assert.equal(issued.getCell("A2").text, "001000");
          const archived = await manager.get("/imports/" + batch);
          assert.equal(archived.body.batch.account_export_available, true);
          const downloader = client();
          await login(downloader, "admin");
          const downloadPath = "/imports/" + batch + "/accounts";
          assert.equal((await downloader.post(downloadPath)).body.error.code, "REAUTH_REQUIRED");
          const download = await manager.post(downloadPath);
          assert.equal(download.status, 200);
          assert.equal(download.headers["cache-control"], "no-store");
          assert.equal(download.body.accounts_xlsx, saved.body.accounts_xlsx);
          const otherDownloader = client();
          await login(otherDownloader, "pengelola-baru");
          assert.equal((await otherDownloader.post("/auth/reauthenticate", { password })).status, 200);
          assert.equal((await otherDownloader.post(downloadPath)).status, 404);
          await db.query(
            "UPDATE import_batches SET expires_at=now()-interval '2 days' WHERE id=$1",
            [batch],
          );
          await owner.query("SELECT app.clean_operational_data()");
          assert.equal((await manager.post(downloadPath)).body.accounts_xlsx, saved.body.accounts_xlsx);
          assert.equal((await manager.get("/imports/" + batch)).body.batch.account_export_available, true);
          assert.equal(
            (await commit(batch, commitKey)).body.accounts_xlsx,
            undefined,
          );
          const account = client();
          const initial = issued.getCell("C2").text;
          const first = await login(account, "001000", initial);
          assert.equal(first.body.stage, "full");
          assert.equal(first.body.user.uses_initial_password, true);
          assert.equal((await account.get("/document-links")).status, 200);
          const personal = randomBytes(4).toString("hex");
          assert.equal(
            (await account.post("/auth/change-password", {
              current_password: initial,
              password: personal.slice(0, 7),
            })).status,
            400,
          );
          assert.equal(
            (
              await account.post("/auth/change-password", {
                current_password: initial,
                password: personal,
              })
            ).status,
            200,
          );
          const again = await send(
            "academic",
            await wb.xlsx.writeBuffer(),
            "Ulang.xlsx",
          );
          assert.equal((await commit(again)).body.accounts_xlsx, undefined);
          assert.equal(
            (await login(account, "001000", personal)).body.user
              .uses_initial_password,
            false,
          );
          const periods = await db.query(
            "SELECT total_days,attendance_percentage,average_score FROM student_metrics WHERE nis='001000' AND semester_id=$1",
            [next],
          );
          assert.equal(periods.rows[0].total_days, 90);
          assert.equal(Number(periods.rows[0].average_score), 0);
          assert.ok(
            Math.abs(Number(periods.rows[0].attendance_percentage) - 94.444) <
              0.01,
          );
          const example = (
            await db.query("SELECT id FROM students WHERE nis='001000'")
          ).rows[0];
          await db.query(
            "INSERT INTO attendance_monthly(student_id,semester_id,month,total_days,hadir,izin,sakit,alpa) VALUES($1,$2,'2026-02-01',20,19,1,0,0)",
            [example.id, next],
          );
          const update = new ExcelJS.Workbook();
          await workbookTemplate(update, db, next);
          update
            .getWorksheet("Kehadiran Semester")
            .addRow(["001000", 80, 2, 3, 5]);
          const updated = await send(
            "academic",
            await update.xlsx.writeBuffer(),
            "Rekap.xlsx",
          );
          assert.equal((await commit(updated)).status, 200);
          const detail = (
            await manager.get(
              "/analytics/students/" + example.id + "?semester_id=" + next,
            )
          ).body;
          assert.equal(detail.attendance_summary.total_days, 90);
          assert.equal(detail.attendance_summary.hadir, 80);
          assert.equal(detail.attendance.length, 0);
          assert.equal(detail.subjects[0].score, 0);
          await db.query(
            "INSERT INTO subjects(code,name) VALUES('SEN','Seni')",
          );
          update.getWorksheet("Nilai Rapor").addRow(["001001", "SEN", 90]);
          const elective = await send(
            "academic",
            await update.xlsx.writeBuffer(),
            "Pilihan.xlsx",
          );
          assert.equal((await commit(elective)).status, 200);
          const counts = await db.query(
            "SELECT nis,subjects_recorded FROM student_metrics WHERE semester_id=$1 AND nis IN ('001000','001001') ORDER BY nis",
            [next],
          );
          assert.deepEqual(
            counts.rows.map((r) => r.subjects_recorded),
            [1, 2],
          );
          const alumni = await send(
            "alumni",
            "nis,tahun_lulus,nama_lengkap,jenis_kelamin,nisn\n001000,2026,,,\n007999,2025,Alumni Arsip,P,",
            "Alumni.csv",
          );
          assert.equal((await commit(alumni)).status, 200);
          assert.equal(
            (
              await db.query(
                "SELECT 1 FROM students WHERE nis IN ('001000','007999') AND status='graduated'",
              )
            ).rowCount,
            2,
          );
          const pdf = await PDFDocument.create();
          pdf.addPage();
          const bytes = Buffer.from(await pdf.save());
          for (const type of ["tka", "diploma"]) {
            const path = "/document-uploads/" + type;
            const preview = await manager.post(path + "/preview", {
              names: ["00123.pdf", "909090.pdf"],
            });
            assert.equal(preview.body.data[0].version, "baru");
            assert.ok(preview.body.data[1].error);
            const saved = await manager.agent
              .post("/api/v1" + path)
              .set("Origin", config.origin)
              .set("X-CSRF-Token", manager.csrf())
              .field("version", preview.body.data[0].version)
              .attach("file", bytes, "00123.pdf");
            assert.equal(saved.status, 201, JSON.stringify(saved.body));
            assert.equal(
              (await student.get("/files/" + saved.body.id + "/url")).status,
              200,
            );
          }
          const removeHistory = (account, importId) => account.agent
            .delete("/api/v1/imports/" + importId)
            .set("Origin", config.origin)
            .set("X-CSRF-Token", account.csrf());
          const otherManager = client();
          await login(otherManager, "pengelola-baru");
          assert.equal((await removeHistory(otherManager, batch)).status, 404);
          assert.equal((await removeHistory(teacher, batch)).status, 403);
          const { rows: [processing] } = await db.query(
            "INSERT INTO import_batches(user_id,kind,status) VALUES($1,'academic','processing') RETURNING id",
            [users.admin],
          );
          assert.equal((await removeHistory(manager, processing.id)).body.error.code, "IMPORT_BUSY");
          await db.query("DELETE FROM import_batches WHERE id=$1", [processing.id]);
          assert.equal((await removeHistory(manager, batch)).status, 200);
          assert.equal((await manager.get("/imports/" + batch)).status, 404);
          assert.equal((await db.query("SELECT 1 FROM import_rows WHERE batch_id=$1", [batch])).rowCount, 0);
          assert.equal((await db.query("SELECT 1 FROM import_account_exports WHERE batch_id=$1", [batch])).rowCount, 0);
          assert.equal((await manager.post(downloadPath)).status, 404);
          const savedAfter = (await manager.get("/analytics/students/" + example.id + "?semester_id=" + next)).body;
          assert.equal(savedAfter.subjects[0].score, 0);
          assert.equal(savedAfter.attendance_summary.hadir, 80);
          assert.equal((await db.query("SELECT 1 FROM audit_logs WHERE action='import_history_deleted' AND entity_id=$1", [batch])).rowCount, 1);
        },
      );
      await t.test(
        "Akun otomatis dari Data Master dan CSV siswa lama",
        async () => {
          const created = await manager.post("/students", {
            nis: "004876",
            name: "Siswa Manual",
            gender: "P",
          });
          assert.equal(created.status, 201);
          const first = created.body.initial_account;
          assert.equal(first.nis, "004876");
          assert.equal(
            (await login(client(), first.nis, first.password)).body.stage,
            "full",
          );
          const archived = await manager.post("/students", {
            nis: "004877",
            name: "Arsip",
            gender: "P",
            status: "graduated",
            graduation_year: 2025,
          });
          assert.equal(archived.status, 201);
          assert.equal(archived.body.initial_account, undefined);
          async function uploadStudents(nis) {
            const csv = [
              "nis,nama_lengkap,nisn,jenis_kelamin,nama_orang_tua",
              nis + ",Siswa CSV,,L,",
            ].join("\n");
            const response = await manager.agent
              .post("/api/v1/imports/students")
              .set("Origin", config.origin)
              .set("X-CSRF-Token", manager.csrf())
              .attach("file", Buffer.from(csv), "siswa.csv");
            assert.equal(response.status, 201);
            return response.body.id;
          }
          const batch = await uploadStudents("004878");
          assert.equal((await commit(batch)).body.result.accounts_created, 1);
          const hashBefore = (
            await db.query(
              "SELECT password_hash FROM users WHERE username='004878'",
            )
          ).rows[0].password_hash;
          assert.equal(
            (await commit(await uploadStudents("004878"))).body.accounts_xlsx,
            undefined,
          );
          assert.equal(
            (
              await db.query(
                "SELECT password_hash FROM users WHERE username='004878'",
              )
            ).rows[0].password_hash === hashBefore,
            true,
          );
          await db.query(
            "INSERT INTO users(username,name,role,password_hash) VALUES('004879','Guru uji','teacher',$1)",
            [hash],
          );
          const conflict = await manager.get(
            "/imports/" + (await uploadStudents("004879")),
          );
          assert.equal(conflict.body.batch.status, "invalid");
          assert.match(conflict.body.data[0].errors[0].message, /004879/);
        },
      );
      await t.test("Hapus akun mencabut sesi dan memisahkan data akademik", async () => {
        const adminClient = client();
        await login(adminClient, "admin");
        const remove = (account, userId) => account.agent
          .delete("/api/v1/users/" + userId)
          .set("Origin", config.origin)
          .set("X-CSRF-Token", account.csrf());
        assert.equal((await remove(teacher, users.admin)).status, 403);
        assert.equal((await remove(adminClient, users.admin)).body.error.code, "REAUTH_REQUIRED");
        assert.equal((await adminClient.post("/auth/reauthenticate", { password })).status, 200);
        assert.equal((await remove(adminClient, users.admin)).body.error.code, "SELF_DELETE");

        const created = await adminClient.post("/students", {
          nis: "006789",
          name: "Siswa Uji Hapus Akun",
          gender: "P",
        });
        assert.equal(created.status, 201);
        const studentId = created.body.data.id;
        const studentClient = client();
        const credentials = created.body.initial_account;
        const loginResult = await login(studentClient, credentials.nis, credentials.password);
        const accountId = loginResult.body.user.id;
        await owner.query(
          "INSERT INTO enrollments(student_id,semester_id,class_id) VALUES($1,$2,$3)",
          [studentId, next, klass],
        );
        assert.equal((await remove(adminClient, accountId)).status, 200);
        assert.equal((await studentClient.get("/auth/me")).status, 401);
        assert.equal((await adminClient.get("/students/" + studentId)).status, 200);
        assert.equal((await db.query("SELECT 1 FROM enrollments WHERE student_id=$1", [studentId])).rowCount, 1);
        assert.equal((await remove(adminClient, accountId)).status, 404);
        assert.equal((await adminClient.post("/users", { role: "student", student_id: studentId })).status, 201);

        const { rows: [formerManager] } = await owner.query(
          "INSERT INTO users(username,name,role,password_hash) VALUES('admin-lama-uji','Pengelola Lama','management',$1) RETURNING id",
          [hash],
        );
        const { rows: [batch] } = await owner.query(
          "INSERT INTO import_batches(user_id,kind,status) VALUES($1,'academic','committed') RETURNING id",
          [formerManager.id],
        );
        assert.equal((await remove(adminClient, formerManager.id)).status, 200);
        assert.equal((await db.query("SELECT user_id FROM import_batches WHERE id=$1", [batch.id])).rows[0].user_id, null);
        assert.equal((await db.query("SELECT 1 FROM audit_logs WHERE action='account_deleted' AND entity_id=$1", [accountId])).rowCount, 1);
      });
      await t.test("Hapus Data Master, satu siswa, dan seluruh siswa", async () => {
        const adminClient = client();
        await login(adminClient, "admin");
        const remove = (account, path) => account.agent
          .delete("/api/v1" + path)
          .set("Origin", config.origin)
          .set("X-CSRF-Token", account.csrf());

        assert.equal((await remove(teacher, "/students")).status, 403);
        assert.equal((await remove(adminClient, "/students")).body.error.code, "REAUTH_REQUIRED");
        assert.equal(
          (await remove(adminClient, "/classes/" + klass)).body.error.code,
          "DATA_IN_USE",
        );
        const added = await adminClient.post("/subjects", {
          code: "UJI-HAPUS",
          name: "Mata pelajaran sementara",
          category: "Umum",
        });
        assert.equal(added.status, 201);
        const subjectPath = "/subjects/" + added.body.data.id;
        assert.equal((await remove(adminClient, subjectPath)).body.deleted, 1);
        assert.equal((await remove(adminClient, subjectPath)).status, 404);
        assert.equal((await adminClient.post("/auth/reauthenticate", { password })).status, 200);
        assert.equal((await remove(adminClient, "/students")).body.error.code, "SEMESTER_LOCKED");
        assert.equal((await adminClient.get("/students/" + s1)).status, 200);
        await owner.query("UPDATE semesters SET locked=false WHERE locked");

        const { rows: [file] } = await owner.query(
          "SELECT id,object_path FROM files WHERE student_id=$1 AND deleted_at IS NULL LIMIT 1",
          [s1],
        );
        const single = await remove(adminClient, "/students/" + s1);
        assert.equal(single.status, 200, JSON.stringify(single.body));
        assert.equal(single.body.deleted, 1);
        assert.equal((await adminClient.get("/students/" + s2)).status, 200);
        assert.equal((await adminClient.get("/files/" + file.id + "/url")).status, 404);
        assert.equal((await student.get("/auth/me")).status, 401);
        assert.equal((await db.query("SELECT 1 FROM pending_file_deletions WHERE object_path=$1", [file.object_path])).rowCount, 1);
        const removedObjects = [];
        await removeQueuedFiles(db, { remove: async (path) => removedObjects.push(path) });
        assert.ok(removedObjects.includes(file.object_path));
        assert.equal((await db.query("SELECT 1 FROM pending_file_deletions WHERE object_path=$1", [file.object_path])).rowCount, 0);

        const before = (await adminClient.get("/students")).body.total;
        const bulk = await remove(adminClient, "/students?search=tidak-ada");
        assert.equal(bulk.status, 200, JSON.stringify(bulk.body));
        assert.equal(bulk.body.deleted, before);
        assert.equal((await adminClient.get("/students")).body.total, 0);
        assert.equal((await adminClient.get("/classes/" + klass)).status, 200);
        assert.equal((await adminClient.get("/auth/me")).status, 200);
        assert.equal((await db.query("SELECT 1 FROM users WHERE role='student'")).rowCount, 0);
        assert.equal((await db.query("SELECT 1 FROM audit_logs WHERE action='students_deleted_all'")).rowCount, 1);
        assert.equal((await remove(adminClient, "/students")).body.deleted, 0);
      });
      await t.test("Logout dan penonaktifan akun mencabut sesi", async () => {
        await student.post("/auth/logout");
        assert.equal((await student.get("/auth/me")).status, 401);
        await owner.query(
          "UPDATE users SET active=false,auth_version=auth_version+1 WHERE id=$1",
          [users.guru],
        );
        assert.equal((await teacher.get("/students")).status, 401);
      });
    } finally {
      if (db) await db.end();
      await owner.end();
      await admin.query(`DROP DATABASE ${dbName} WITH (FORCE)`);
      await admin.query(`DROP ROLE ${role}`);
      await admin.end();
    }
  },
);
