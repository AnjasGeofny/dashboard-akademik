export function getStudentDashboardView(data) {
  const summary = data.summary;
  return {
    history: data.series.map((row) => ({
      semesterId: row.semester_id,
      label: row.label,
      className: row.class_name,
      avgScore: row.average_score,
      attendancePct: row.attendance_percentage,
      status: row.status,
    })),
    scores: data.subjects.filter((row) => row.score !== null),
    weakSubjects: data.subjects
      .filter((row) => row.score !== null && row.score < 75)
      .sort((a, b) => a.score - b.score),
    highestSubject: data.subjects.find(
      (row) => row.score !== null && row.score === summary?.highest_score,
    )?.subject,
    lowestSubject: data.subjects.find(
      (row) => row.score !== null && row.score === summary?.lowest_score,
    )?.subject,
    subjectOptions: [
      ...new Map(data.subject_series.map((row) => [row.code, row.name])),
    ],
  };
}
