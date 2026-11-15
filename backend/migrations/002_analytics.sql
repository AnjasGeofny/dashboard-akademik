SET search_path TO app, public;
CREATE VIEW student_metrics AS
WITH marks AS (
 SELECT student_id,semester_id,avg(score) AS average_score,count(*) AS subjects_recorded,min(score) AS lowest_score,max(score) AS highest_score
 FROM report_grades GROUP BY student_id,semester_id
), expected AS (
 SELECT class_id,semester_id,count(*) AS subjects_expected FROM class_subjects GROUP BY class_id,semester_id
), attendance AS (
 SELECT student_id,semester_id,sum(total_days) AS total_days,sum(hadir) AS hadir,sum(izin) AS izin,sum(sakit) AS sakit,sum(alpa) AS alpa,
 count(*) AS months_recorded,100.0*sum(hadir)/nullif(sum(total_days),0) AS attendance_percentage
 FROM attendance_monthly GROUP BY student_id,semester_id
)
SELECT s.id AS student_id,s.nis,s.name,s.gender,e.semester_id,e.class_id,c.name AS class_name,c.grade_level,
 m.average_score,m.lowest_score,m.highest_score,coalesce(m.subjects_recorded,0)::int AS subjects_recorded,
 coalesce(x.subjects_expected,0)::int AS subjects_expected,a.attendance_percentage,
 coalesce(a.total_days,0)::int AS total_days,coalesce(a.hadir,0)::int AS hadir,coalesce(a.izin,0)::int AS izin,
 coalesce(a.sakit,0)::int AS sakit,coalesce(a.alpa,0)::int AS alpa,coalesce(a.months_recorded,0)::int AS months_recorded,
 CASE WHEN m.average_score IS NULL OR a.attendance_percentage IS NULL OR coalesce(x.subjects_expected,0)=0 OR m.subjects_recorded<x.subjects_expected THEN NULL
 WHEN m.average_score<70 OR a.attendance_percentage<75 THEN 'Perlu Perhatian'
 WHEN m.average_score<78 OR a.attendance_percentage<85 THEN 'Perlu Dipantau' ELSE 'Baik' END AS status
FROM enrollments e JOIN students s ON s.id=e.student_id JOIN classes c ON c.id=e.class_id
LEFT JOIN marks m ON m.student_id=s.id AND m.semester_id=e.semester_id
LEFT JOIN expected x ON x.class_id=e.class_id AND x.semester_id=e.semester_id
LEFT JOIN attendance a ON a.student_id=s.id AND a.semester_id=e.semester_id;
