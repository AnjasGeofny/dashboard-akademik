import { test } from "node:test";
import assert from "node:assert/strict";
import pg from "pg";
import { readFile, readdir } from "node:fs/promises";
import { randomBytes, randomUUID } from "node:crypto";
import request from "supertest";
import { createApp } from "../src/app.js";
import { createPool } from "../src/db/pool.js";
import { hashPassword, createTotp } from "../src/modules/auth/crypto.js";
const url = process.env.TEST_DATABASE_URL;
test(
  "Integrasi PostgreSQL: akses, MFA, impor, analitik, dan sesi",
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
      for (const name of (
        await readdir(new URL("../migrations/", import.meta.url))
      )
        .filter((n) => n.endsWith(".sql"))
        .sort())
        await owner.query(
          await readFile(
            new URL(`../migrations/${name}`, import.meta.url),
            "utf8",
          ),
        );
      await owner.query(
        `GRANT USAGE ON SCHEMA app TO ${role}; GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA app TO ${role}; GRANT USAGE,SELECT ON ALL SEQUENCES IN SCHEMA app TO ${role}; REVOKE UPDATE,DELETE,TRUNCATE ON app.audit_logs FROM ${role}`,
      );
      target.username = role;
      target.password = rolePassword;
      db = createPool(target.href);
      const config = {
        production: false,
        origin: "http://localhost:5173",
        key: randomBytes(32),
        trustProxy: false,
        cspReportOnly: false,
        allowImports: true,
        limits: { write: 200, upload: 20 },
      };
      let signs = 0;
      t.mock.method(globalThis, "fetch", async (url, options) => {
        assert.ok(
          url.startsWith(
            "https://storage.example.test/storage/v1/object/sign/",
          ),
        );
        assert.equal(JSON.parse(options.body).expiresIn, 300);
        assert.equal(
          options.headers.Authorization,
          "Bearer synthetic-storage-key",
        );
        signs++;
        return Response.json({
          signedURL: "/object/sign/certificates/test.pdf?token=synthetic",
        });
      });
      config.supabaseUrl = "https://storage.example.test";
      config.storageKey = "synthetic-storage-key";
      config.bucket = "certificates";
      const app = createApp(db, config),
        password = "kata sandi integrasi panjang";
      const hash = await hashPassword(password);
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
      const users = {};
      for (const [username, roleName, student] of [
        ["admin", "management", null],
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
      let totp, codes;
      await t.test(
        "MFA pengelola wajib, kode pemulihan hanya sekali pakai",
        async () => {
          assert.equal((await login(manager, "admin")).body.stage, "mfa");
          assert.equal((await manager.get("/students")).status, 401);
          const setup = await manager.post("/auth/mfa/setup");
          assert.equal(setup.status, 200);
          totp = createTotp("admin", setup.body.secret);
          let r = await manager.post("/auth/mfa/verify", {
            code: totp.generate(),
          });
          assert.equal(r.status, 200, JSON.stringify(r.body));
          assert.equal(r.body.recovery_codes.length, 10);
          codes = r.body.recovery_codes;
          manager.setCsrf(r.body.csrf_token);
          assert.equal((await manager.get("/students")).status, 200);
          const other = client();
          await login(other, "admin");
          assert.equal(
            (await other.post("/auth/mfa/verify", { code: totp.generate() }))
              .status,
            401,
          );
          r = await other.post("/auth/mfa/verify", { code: codes[0] });
          assert.equal(r.status, 200);
          other.setCsrf(r.body.csrf_token);
          await other.post("/auth/logout");
          await login(other, "admin");
          assert.equal(
            (await other.post("/auth/mfa/verify", { code: codes[0] })).status,
            401,
          );
        },
      );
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
      await t.test(
        "Tantangan kedaluwarsa dan lima percobaan gagal tidak dapat digunakan",
        async () => {
          const exhausted = client();
          await login(exhausted, "admin");
          for (let i = 0; i < 5; i++)
            assert.equal(
              (await exhausted.post("/auth/mfa/verify", { code: "invalid" }))
                .status,
              401,
            );
          assert.equal(
            (await exhausted.post("/auth/mfa/verify", { code: codes[1] }))
              .status,
            401,
          );
          const expired = client();
          await login(expired, "admin");
          await owner.query(
            "UPDATE sessions SET expires_at=now()-interval '1 second' WHERE csrf_token=$1",
            [expired.csrf()],
          );
          assert.equal(
            (await expired.post("/auth/mfa/verify", { code: codes[1] })).status,
            403,
          );
          assert.equal((await expired.get("/students")).status, 401);
        },
      );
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
          assert.ok(permitted.body.url.includes("/storage/v1/object/sign/"));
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
        "Autentikasi ulang, password sementara, dan perubahan peran mencabut sesi",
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
                code: codes[1],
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
          assert.equal(
            (
              await owner.query("SELECT mfa_enabled FROM users WHERE id=$1", [
                users.admin,
              ])
            ).rows[0].mfa_enabled,
            true,
          );
          const changed = await manager.agent
            .put(`/api/v1/users/${users["00124"]}/role`)
            .set("Origin", config.origin)
            .set("X-CSRF-Token", manager.csrf())
            .send({ role: "teacher", student_id: null });
          assert.equal(changed.status, 200);
          assert.equal((await secondStudent.get("/students")).status, 401);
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
          assert.equal(
            data.series.find((s) => s.semester_id === next).average_score,
            null,
          );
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
