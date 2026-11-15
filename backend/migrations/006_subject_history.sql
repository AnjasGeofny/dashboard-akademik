SET search_path TO app, public;
CREATE FUNCTION keep_subject_code() RETURNS trigger LANGUAGE plpgsql SET search_path=app,pg_temp AS $$
BEGIN
 IF NEW.code IS DISTINCT FROM OLD.code AND
   (EXISTS(SELECT 1 FROM class_subjects WHERE subject_id=OLD.id)
    OR EXISTS(SELECT 1 FROM report_grades WHERE subject_id=OLD.id))
 THEN RAISE EXCEPTION 'Kode mapel yang sudah digunakan tidak dapat diganti'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER stable_subject_code BEFORE UPDATE ON subjects FOR EACH ROW EXECUTE FUNCTION keep_subject_code();

CREATE FUNCTION touch_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 NEW.updated_at=now();
 RETURN NEW;
END $$;
CREATE TRIGGER touch_students BEFORE UPDATE ON students FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
CREATE TRIGGER touch_grades BEFORE UPDATE ON report_grades FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
CREATE TRIGGER touch_attendance BEFORE UPDATE ON attendance_monthly FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
