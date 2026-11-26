SET search_path TO app, public;
CREATE TABLE attendance_semester (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 student_id uuid NOT NULL, semester_id uuid NOT NULL,
 hadir int NOT NULL CHECK(hadir BETWEEN 0 AND 366), sakit int NOT NULL CHECK(sakit BETWEEN 0 AND 366),
 alpa int NOT NULL CHECK(alpa BETWEEN 0 AND 366), izin int NOT NULL CHECK(izin BETWEEN 0 AND 366),
 total_days int GENERATED ALWAYS AS (hadir+sakit+alpa+izin) STORED CHECK(total_days<=366),
 UNIQUE(student_id,semester_id), FOREIGN KEY(student_id,semester_id) REFERENCES enrollments(student_id,semester_id)
);
CREATE TRIGGER semester_attendance_period BEFORE INSERT OR UPDATE OR DELETE ON attendance_semester FOR EACH ROW EXECUTE FUNCTION protect_period();
ALTER TABLE files ADD UNIQUE(id,student_id);
ALTER TABLE document_links ALTER COLUMN url DROP NOT NULL, ADD COLUMN file_id uuid,
 ADD FOREIGN KEY(file_id,student_id) REFERENCES files(id,student_id),
 ADD CHECK(num_nonnulls(url,file_id)=1);
CREATE OR REPLACE FUNCTION protect_period() RETURNS trigger LANGUAGE plpgsql SET search_path=app,pg_temp AS $$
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
 IF TG_OP<>'DELETE' AND TG_TABLE_NAME='attendance_monthly' THEN
   IF NOT EXISTS(SELECT 1 FROM semesters WHERE id=sid AND NEW.month BETWEEN date_trunc('month',starts_on)::date AND date_trunc('month',ends_on)::date)
   THEN RAISE EXCEPTION 'Bulan di luar semester'; END IF;
 END IF;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF; RETURN NEW;
END $$;
SET search_path TO app, public;
CREATE OR REPLACE VIEW student_metrics AS
WITH marks AS (
 SELECT student_id,semester_id,avg(score) AS average_score,count(*) AS subjects_recorded,min(score) AS lowest_score,max(score) AS highest_score
 FROM report_grades GROUP BY student_id,semester_id
), attendance AS (
 SELECT student_id,semester_id,sum(total_days) AS total_days,sum(hadir) AS hadir,sum(izin) AS izin,sum(sakit) AS sakit,sum(alpa) AS alpa,
 count(*) AS months_recorded,100.0*sum(hadir)/nullif(sum(total_days),0) AS attendance_percentage
 FROM attendance_monthly m WHERE NOT EXISTS (SELECT 1 FROM attendance_semester a WHERE (a.student_id,a.semester_id)=(m.student_id,m.semester_id)) GROUP BY student_id,semester_id
 UNION ALL SELECT student_id,semester_id,total_days,hadir,izin,sakit,alpa,0,100.0*hadir/nullif(total_days,0) FROM attendance_semester
)
SELECT s.id AS student_id,s.nis,s.name,s.gender,e.semester_id,e.class_id,c.name AS class_name,c.grade_level,
 m.average_score,m.lowest_score,m.highest_score,coalesce(m.subjects_recorded,0)::int AS subjects_recorded,
 NULL::int AS subjects_expected,a.attendance_percentage,
 coalesce(a.total_days,0)::int AS total_days,coalesce(a.hadir,0)::int AS hadir,coalesce(a.izin,0)::int AS izin,
 coalesce(a.sakit,0)::int AS sakit,coalesce(a.alpa,0)::int AS alpa,coalesce(a.months_recorded,0)::int AS months_recorded,
 CASE WHEN m.average_score IS NULL OR a.attendance_percentage IS NULL THEN NULL
 WHEN m.average_score<70 OR a.attendance_percentage<75 THEN 'Perlu Perhatian'
 WHEN m.average_score<78 OR a.attendance_percentage<85 THEN 'Perlu Dipantau' ELSE 'Baik' END AS status
FROM enrollments e JOIN students s ON s.id=e.student_id JOIN classes c ON c.id=e.class_id
LEFT JOIN marks m ON m.student_id=s.id AND m.semester_id=e.semester_id

LEFT JOIN attendance a ON a.student_id=s.id AND a.semester_id=e.semester_id;

DO $$ DECLARE entry record;
BEGIN
 FOR entry IN SELECT grantee,privilege_type FROM information_schema.role_table_grants
 WHERE table_schema='app' AND table_name='attendance_monthly' AND grantee<>current_user
 AND privilege_type IN ('SELECT','INSERT','UPDATE','DELETE')
 LOOP EXECUTE format('GRANT %s ON app.attendance_semester TO %I',entry.privilege_type,entry.grantee); END LOOP;
END $$;
