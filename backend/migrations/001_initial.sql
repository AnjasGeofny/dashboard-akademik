CREATE SCHEMA IF NOT EXISTS app;
REVOKE ALL ON SCHEMA app FROM PUBLIC;
SET search_path TO app, public;
CREATE TABLE students (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), nis text UNIQUE NOT NULL, nisn text,
 name text NOT NULL, gender text NOT NULL CHECK(gender IN ('L','P')), parent_name text NOT NULL DEFAULT '',
 status text NOT NULL DEFAULT 'active' CHECK(status IN ('active','graduated','inactive')), graduation_year int,
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE users (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), username text UNIQUE NOT NULL, name text NOT NULL,
 password_hash text NOT NULL, role text NOT NULL CHECK(role IN ('management','teacher','student')),
 student_id uuid UNIQUE REFERENCES students(id), active boolean NOT NULL DEFAULT true,
 must_change_password boolean NOT NULL DEFAULT true, temporary_expires_at timestamptz,
 mfa_secret text, mfa_enabled boolean NOT NULL DEFAULT false, mfa_last_step bigint NOT NULL DEFAULT -1,
 auth_version int NOT NULL DEFAULT 1, created_at timestamptz NOT NULL DEFAULT now(),
 CHECK ((role='student') = (student_id IS NOT NULL))
);
CREATE TABLE sessions (
 token_hash text PRIMARY KEY, user_id uuid REFERENCES users(id) ON DELETE CASCADE, csrf_token text NOT NULL,
 stage text NOT NULL DEFAULT 'anonymous', auth_version int, attempts int NOT NULL DEFAULT 0,
 pending_secret text, reauthenticated_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(), last_seen_at timestamptz NOT NULL DEFAULT now(), expires_at timestamptz NOT NULL
);
CREATE INDEX ON sessions(user_id);
CREATE TABLE recovery_codes (user_id uuid REFERENCES users(id), code_hash text NOT NULL, PRIMARY KEY(user_id,code_hash));
CREATE TABLE rate_limits (key text PRIMARY KEY, count int NOT NULL, expires_at timestamptz NOT NULL);
CREATE TABLE audit_logs (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, actor_id uuid REFERENCES users(id),
 action text NOT NULL, entity text, entity_id text, changes jsonb, security boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE academic_years (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text UNIQUE NOT NULL, starts_on date NOT NULL, ends_on date NOT NULL,
 CHECK(ends_on>starts_on)
);
CREATE TABLE semesters (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), academic_year_id uuid NOT NULL REFERENCES academic_years(id),
 name text NOT NULL CHECK(name IN ('ganjil','genap')), starts_on date NOT NULL, ends_on date NOT NULL, locked boolean NOT NULL DEFAULT false,
 UNIQUE(academic_year_id,name), CHECK(ends_on>starts_on)
);
CREATE TABLE classes (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), academic_year_id uuid NOT NULL REFERENCES academic_years(id),
 code text NOT NULL, name text NOT NULL, grade_level int NOT NULL CHECK(grade_level IN (10,11,12)),
 homeroom_teacher text NOT NULL DEFAULT '', active boolean NOT NULL DEFAULT true, UNIQUE(academic_year_id,code)
);
CREATE TABLE enrollments (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), student_id uuid NOT NULL REFERENCES students(id),
 semester_id uuid NOT NULL REFERENCES semesters(id), class_id uuid NOT NULL REFERENCES classes(id),
 UNIQUE(student_id,semester_id)
);
CREATE INDEX ON enrollments(semester_id,class_id);
CREATE TABLE subjects (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), code text UNIQUE NOT NULL, name text NOT NULL,
 category text NOT NULL DEFAULT 'Umum', active boolean NOT NULL DEFAULT true
);
CREATE TABLE class_subjects (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), class_id uuid NOT NULL REFERENCES classes(id),
 semester_id uuid NOT NULL REFERENCES semesters(id), subject_id uuid NOT NULL REFERENCES subjects(id),
 UNIQUE(class_id,semester_id,subject_id)
);
CREATE TABLE report_grades (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), student_id uuid NOT NULL REFERENCES students(id),
 semester_id uuid NOT NULL REFERENCES semesters(id), subject_id uuid NOT NULL REFERENCES subjects(id),
 score numeric(5,2) NOT NULL CHECK(score BETWEEN 0 AND 100), updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(student_id,semester_id,subject_id), FOREIGN KEY(student_id,semester_id) REFERENCES enrollments(student_id,semester_id)
);
CREATE INDEX ON report_grades(semester_id,subject_id);
CREATE TABLE attendance_monthly (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), student_id uuid NOT NULL REFERENCES students(id),
 semester_id uuid NOT NULL REFERENCES semesters(id), month date NOT NULL CHECK(extract(day FROM month)=1),
 total_days int NOT NULL CHECK(total_days BETWEEN 0 AND 31), hadir int NOT NULL CHECK(hadir>=0),
 izin int NOT NULL CHECK(izin>=0), sakit int NOT NULL CHECK(sakit>=0), alpa int NOT NULL CHECK(alpa>=0),
 updated_at timestamptz NOT NULL DEFAULT now(), CHECK(hadir+izin+sakit+alpa=total_days),
 UNIQUE(student_id,semester_id,month), FOREIGN KEY(student_id,semester_id) REFERENCES enrollments(student_id,semester_id)
);
CREATE TABLE files (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), student_id uuid NOT NULL REFERENCES students(id),
 object_path text UNIQUE NOT NULL, name text NOT NULL, mime text NOT NULL, size int NOT NULL CHECK(size BETWEEN 1 AND 1048576),
 created_at timestamptz NOT NULL DEFAULT now(), deleted_at timestamptz
);
CREATE TABLE achievements (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), student_id uuid NOT NULL REFERENCES students(id),
 type text NOT NULL CHECK(type IN ('academic','non-academic')), title text NOT NULL, category text NOT NULL,
 level text NOT NULL, rank text NOT NULL, organizer text NOT NULL DEFAULT '', date date NOT NULL,
 file_id uuid REFERENCES files(id), drive_url text, CHECK(file_id IS NULL OR drive_url IS NULL)
);
CREATE TABLE extracurriculars (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text UNIQUE NOT NULL, active boolean NOT NULL DEFAULT true);
CREATE TABLE extracurricular_memberships (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), student_id uuid NOT NULL REFERENCES students(id),
 extracurricular_id uuid NOT NULL REFERENCES extracurriculars(id), academic_year_id uuid NOT NULL REFERENCES academic_years(id),
 role text NOT NULL DEFAULT 'Anggota', status text NOT NULL CHECK(status IN ('Aktif','Selesai')),
 UNIQUE(student_id,extracurricular_id,academic_year_id)
);
CREATE TABLE document_links (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), student_id uuid NOT NULL REFERENCES students(id),
 type text NOT NULL CHECK(type IN ('diploma','tka')), url text NOT NULL, UNIQUE(student_id,type)
);
CREATE TABLE data_revision (id int PRIMARY KEY CHECK(id=1), revision bigint NOT NULL DEFAULT 0);
INSERT INTO data_revision(id) VALUES(1);
CREATE TABLE import_batches (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES users(id), kind text NOT NULL,
 status text NOT NULL CHECK(status IN ('processing','ready','invalid','committed','failed')),
 revision bigint, result jsonb, commit_key uuid UNIQUE,
 created_at timestamptz NOT NULL DEFAULT now(), expires_at timestamptz NOT NULL DEFAULT now()+interval '24 hours'
);
CREATE TABLE import_rows (
 batch_id uuid REFERENCES import_batches(id) ON DELETE CASCADE, row_number int NOT NULL,
 data jsonb NOT NULL, errors jsonb NOT NULL DEFAULT '[]', change text,
 PRIMARY KEY(batch_id,row_number)
);
CREATE FUNCTION protect_period() RETURNS trigger LANGUAGE plpgsql SET search_path=app,pg_temp AS $$
DECLARE sid uuid; cy uuid; sy uuid;
BEGIN
 sid := CASE WHEN TG_OP='DELETE' THEN OLD.semester_id ELSE NEW.semester_id END;
 PERFORM id FROM semesters WHERE id=sid AND NOT locked FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Semester terkunci atau tidak ditemukan'; END IF;
 IF TG_OP='UPDATE' AND OLD.semester_id<>NEW.semester_id THEN
   PERFORM id FROM semesters WHERE id=OLD.semester_id AND NOT locked FOR SHARE;
   IF NOT FOUND THEN RAISE EXCEPTION 'Semester asal terkunci'; END IF;
 END IF;
 IF TG_OP<>'DELETE' AND TG_TABLE_NAME IN ('enrollments','class_subjects') THEN
   SELECT academic_year_id INTO cy FROM classes WHERE id=NEW.class_id;
   SELECT academic_year_id INTO sy FROM semesters WHERE id=sid;
   IF cy IS DISTINCT FROM sy THEN RAISE EXCEPTION 'Tahun ajaran kelas tidak sesuai'; END IF;
 END IF;
 IF TG_OP<>'DELETE' AND TG_TABLE_NAME='report_grades' THEN
   IF NOT EXISTS(SELECT 1 FROM enrollments e JOIN class_subjects cs ON cs.class_id=e.class_id AND cs.semester_id=e.semester_id
     WHERE e.student_id=NEW.student_id AND e.semester_id=NEW.semester_id AND cs.subject_id=NEW.subject_id)
   THEN RAISE EXCEPTION 'Mapel tidak tersedia pada kelas siswa'; END IF;
 END IF;
 IF TG_OP<>'DELETE' AND TG_TABLE_NAME='attendance_monthly' THEN
   IF NOT EXISTS(SELECT 1 FROM semesters WHERE id=sid AND NEW.month BETWEEN date_trunc('month',starts_on)::date AND date_trunc('month',ends_on)::date)
   THEN RAISE EXCEPTION 'Bulan di luar semester'; END IF;
 END IF;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF; RETURN NEW;
END $$;
CREATE TRIGGER period_enrollments BEFORE INSERT OR UPDATE OR DELETE ON enrollments FOR EACH ROW EXECUTE FUNCTION protect_period();
CREATE TRIGGER period_subjects BEFORE INSERT OR UPDATE OR DELETE ON class_subjects FOR EACH ROW EXECUTE FUNCTION protect_period();
CREATE TRIGGER period_grades BEFORE INSERT OR UPDATE OR DELETE ON report_grades FOR EACH ROW EXECUTE FUNCTION protect_period();
CREATE TRIGGER period_attendance BEFORE INSERT OR UPDATE OR DELETE ON attendance_monthly FOR EACH ROW EXECUTE FUNCTION protect_period();
DO $$ BEGIN
 IF EXISTS(SELECT FROM pg_roles WHERE rolname='anon') THEN REVOKE ALL ON SCHEMA app FROM anon; END IF;
 IF EXISTS(SELECT FROM pg_roles WHERE rolname='authenticated') THEN REVOKE ALL ON SCHEMA app FROM authenticated; END IF;
END $$;
