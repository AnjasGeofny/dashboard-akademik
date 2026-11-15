CREATE INDEX ON app.attendance_monthly(semester_id,student_id);
CREATE INDEX ON app.class_subjects(semester_id,class_id);
CREATE INDEX ON app.achievements(student_id,type,date);
CREATE INDEX ON app.document_links(student_id);
CREATE INDEX ON app.extracurricular_memberships(student_id);
CREATE INDEX ON app.import_batches(user_id,created_at DESC);
CREATE INDEX ON app.audit_logs(created_at);
