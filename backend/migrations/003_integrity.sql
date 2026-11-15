SET search_path TO app, public;
CREATE FUNCTION reference_integrity() RETURNS trigger LANGUAGE plpgsql SET search_path=app,pg_temp AS $$
BEGIN
 IF TG_TABLE_NAME='semesters' THEN
   IF NOT EXISTS(SELECT 1 FROM academic_years WHERE id=NEW.academic_year_id AND NEW.starts_on>=starts_on AND NEW.ends_on<=ends_on)
   THEN RAISE EXCEPTION 'Tanggal semester di luar tahun ajaran'; END IF;
   IF TG_OP='UPDATE' AND (OLD.starts_on<>NEW.starts_on OR OLD.ends_on<>NEW.ends_on OR OLD.academic_year_id<>NEW.academic_year_id) AND EXISTS(SELECT 1 FROM enrollments WHERE semester_id=OLD.id)
   THEN RAISE EXCEPTION 'Periode sudah digunakan'; END IF;
 ELSIF TG_TABLE_NAME='classes' THEN
   IF OLD.academic_year_id<>NEW.academic_year_id AND EXISTS(SELECT 1 FROM enrollments WHERE class_id=OLD.id)
   THEN RAISE EXCEPTION 'Kelas sudah digunakan'; END IF;
 ELSIF TG_TABLE_NAME='class_subjects' AND TG_OP='UPDATE' THEN
   IF (NEW.class_id,NEW.semester_id,NEW.subject_id) IS DISTINCT FROM (OLD.class_id,OLD.semester_id,OLD.subject_id)
   AND EXISTS(SELECT 1 FROM report_grades g JOIN enrollments e USING(student_id,semester_id) WHERE e.class_id=OLD.class_id AND g.semester_id=OLD.semester_id AND g.subject_id=OLD.subject_id)
   THEN RAISE EXCEPTION 'Mapel kelas sudah mempunyai nilai'; END IF;
 ELSIF TG_TABLE_NAME='enrollments' AND TG_OP='UPDATE' THEN
   IF (NEW.student_id,NEW.semester_id,NEW.class_id) IS DISTINCT FROM (OLD.student_id,OLD.semester_id,OLD.class_id)
   AND (EXISTS(SELECT 1 FROM report_grades WHERE student_id=OLD.student_id AND semester_id=OLD.semester_id)
     OR EXISTS(SELECT 1 FROM attendance_monthly WHERE student_id=OLD.student_id AND semester_id=OLD.semester_id))
   THEN RAISE EXCEPTION 'Penempatan sudah mempunyai data'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER semester_integrity BEFORE INSERT OR UPDATE ON semesters FOR EACH ROW EXECUTE FUNCTION reference_integrity();
CREATE TRIGGER class_integrity BEFORE UPDATE ON classes FOR EACH ROW EXECUTE FUNCTION reference_integrity();
CREATE TRIGGER subject_integrity BEFORE UPDATE ON class_subjects FOR EACH ROW EXECUTE FUNCTION reference_integrity();
CREATE TRIGGER enrollment_integrity BEFORE UPDATE ON enrollments FOR EACH ROW EXECUTE FUNCTION reference_integrity();
CREATE FUNCTION clean_operational_data() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=app,pg_temp AS $$
BEGIN
 DELETE FROM sessions WHERE expires_at<now() OR last_seen_at<now()-interval '30 minutes';
 DELETE FROM rate_limits WHERE expires_at<now();
 DELETE FROM import_rows WHERE batch_id IN (SELECT id FROM import_batches WHERE expires_at<now());
 DELETE FROM audit_logs WHERE (security AND created_at<now()-interval '90 days') OR (NOT security AND created_at<now()-interval '2 years');
END $$;
REVOKE ALL ON FUNCTION clean_operational_data() FROM PUBLIC;
