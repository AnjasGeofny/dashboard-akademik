import { grades } from '../data/grades';
import { attendance } from '../data/attendance';
import { students } from '../data/students';
import { classes } from '../data/classes';
import { semesters } from '../data/academicYears';
import { studentClassHistory } from '../data/studentClassHistory';
import { extracurricularParticipations } from '../data/extracurriculars';

export function getStudentExtracurriculars(studentId) {
  return extracurricularParticipations
    .filter((item) => item.student_id === studentId)
    .sort((a, b) => b.academic_year.localeCompare(a.academic_year) || a.name.localeCompare(b.name, 'id'));
}

export function getAchievementSummary(academic, nonAcademic) {
  return {
    totalAchievements: academic.length + nonAcademic.length,
  };
}

export function getAchievementCategoryCounts(items) {
  return items.reduce((counts, item) => {
    counts[item.category] = (counts[item.category] || 0) + 1;
    return counts;
  }, { all: items.length });
}

export function getSchoolTotals() {
  return {
    totalStudents: students.length,
    totalClasses: classes.length,
  };
}

export function getClassMonitoringSummary(semesterId) {
  const rows = classes.map((entry) => ({
    classId: entry.id,
    label: entry.name,
    total: 0,
    baik: 0,
    dipantau: 0,
    perhatian: 0,
  }));
  const byClass = new Map(rows.map((entry) => [entry.classId, entry]));
  const statusKeys = { Baik: 'baik', 'Perlu Dipantau': 'dipantau', 'Perlu Perhatian': 'perhatian' };
  for (const student of getEnrichedStudents(semesterId)) {
    const row = byClass.get(student.class_id);
    if (!row) continue;
    row.total += 1;
    row[statusKeys[student.status]] += 1;
  }
  return rows;
}

export function getStudentSemesterHistory(studentId) {
  return semesters.map((semester) => {
    const studentGrades = grades.filter((g) => g.student_id === studentId && g.semester_id === semester.id);
    const studentAttendance = getStudentAttendance(studentId, semester.id);
    const enrollment = studentClassHistory.find((entry) =>
      entry.student_id === studentId && entry.academic_year_id === semester.academic_year_id
    );
    const studentClass = classes.find((entry) => entry.id === enrollment?.class_id);
    const avgScore = studentGrades.length ? getAverageScore(studentGrades) : null;
    const attendancePct = studentAttendance.length ? getAttendancePercentage(studentAttendance) : null;
    return {
      semesterId: semester.id,
      label: semester.label,
      className: studentClass?.name ?? null,
      avgScore,
      attendancePct,
      status: avgScore !== null && attendancePct !== null ? getStudentStatus(avgScore, attendancePct) : null,
      hasData: studentGrades.length > 0 || studentAttendance.length > 0,
    };
  });
}

/**
 * Calculate average score from an array of grade objects
 */
export function getAverageScore(gradesList) {
  if (!gradesList || gradesList.length === 0) return 0;
  const sum = gradesList.reduce((acc, g) => acc + g.score, 0);
  return Math.round((sum / gradesList.length) * 10) / 10;
}

/**
 * Calculate attendance percentage for given attendance records
 */
export function getAttendancePercentage(attendanceList) {
  if (!attendanceList || attendanceList.length === 0) return 0;
  const totalDays = attendanceList.reduce((acc, a) => acc + a.total_days, 0);
  const totalHadir = attendanceList.reduce((acc, a) => acc + a.hadir, 0);
  if (totalDays === 0) return 0;
  return Math.round((totalHadir / totalDays) * 1000) / 10;
}

/**
 * Get attendance summary (totals)
 */
export function getAttendanceSummary(attendanceList) {
  if (!attendanceList || attendanceList.length === 0) {
    return { total_days: 0, hadir: 0, izin: 0, sakit: 0, alpha: 0 };
  }
  return attendanceList.reduce(
    (acc, a) => ({
      total_days: acc.total_days + a.total_days,
      hadir: acc.hadir + a.hadir,
      izin: acc.izin + a.izin,
      sakit: acc.sakit + a.sakit,
      alpha: acc.alpha + a.alpha,
    }),
    { total_days: 0, hadir: 0, izin: 0, sakit: 0, alpha: 0 }
  );
}

/**
 * Determine student monitoring status based on average score and attendance
 */
export function getStudentStatus(avgScore, attendancePct) {
  if (avgScore < 70 || attendancePct < 75) return 'Perlu Perhatian';
  if (avgScore < 78 || attendancePct < 85) return 'Perlu Dipantau';
  return 'Baik';
}

/**
 * Get status color class
 */
export function getStatusColor(status) {
  switch (status) {
    case 'Baik': return 'success';
    case 'Perlu Dipantau': return 'warning';
    case 'Perlu Perhatian': return 'danger';
    default: return 'default';
  }
}

/**
 * Get student count per class from a student list.
 * Returns an object keyed by class_id.
 */
export function getClassStudentCounts(studentsList) {
  const counts = {};
  for (const student of studentsList || []) {
    counts[student.class_id] = (counts[student.class_id] || 0) + 1;
  }
  return counts;
}

/**
 * Get alumni count per graduation year.
 * Returns an object keyed by graduation_year.
 */
export function getAlumniCountsByYear(alumniList) {
  const counts = {};
  for (const alum of alumniList || []) {
    counts[alum.graduation_year] = (counts[alum.graduation_year] || 0) + 1;
  }
  return counts;
}

/**
 * Get all student data enriched with calculated fields
 */
export function getEnrichedStudents(semesterId) {
  return students.map((student) => {
    const studentGrades = grades.filter(
      (g) => g.student_id === student.id && (!semesterId || g.semester_id === semesterId)
    );
    const studentAttendance = attendance.filter(
      (a) => a.student_id === student.id && (!semesterId || a.semester_id === semesterId)
    );

    const avg = getAverageScore(studentGrades);
    const attPct = getAttendancePercentage(studentAttendance);
    const attSummary = getAttendanceSummary(studentAttendance);
    const status = getStudentStatus(avg, attPct);

    const studentClass = classes.find((c) => c.id === student.class_id);

    // Get highest and lowest scores
    const scores = studentGrades.map((g) => g.score);
    const highest = scores.length > 0 ? Math.max(...scores) : 0;
    const lowest = scores.length > 0 ? Math.min(...scores) : 0;

    return {
      ...student,
      className: studentClass?.name || '',
      gradeLevel: studentClass?.grade_level || 0,
      avgScore: avg,
      highestScore: highest,
      lowestScore: lowest,
      attendancePct: attPct,
      attendanceSummary: attSummary,
      status,
    };
  });
}

/**
 * Get students that need attention
 */
export function getStudentsNeedingAttention(semesterId) {
  const enriched = getEnrichedStudents(semesterId);
  return enriched.filter((s) => s.status === 'Perlu Perhatian' || s.status === 'Perlu Dipantau');
}

/**
 * Get monitoring summary: jumlah siswa per status pemantauan
 */
export function getMonitoringSummary(semesterId) {
  const enriched = getEnrichedStudents(semesterId);
  const perhatian = enriched.filter((s) => s.status === 'Perlu Perhatian').length;
  const dipantau = enriched.filter((s) => s.status === 'Perlu Dipantau').length;
  return { perhatian, dipantau, total: perhatian + dipantau };
}

/**
 * Get average score grouped by grade level
 */
export function getAverageByGradeLevel(semesterId) {
  const levels = [10, 11, 12];
  return levels.map((level) => {
    const classIds = classes.filter((c) => c.grade_level === level).map((c) => c.id);
    const studentIds = students.filter((s) => classIds.includes(s.class_id)).map((s) => s.id);
    const filteredGrades = grades.filter(
      (g) => studentIds.includes(g.student_id) && (!semesterId || g.semester_id === semesterId)
    );
    return {
      level,
      label: level === 10 ? 'X' : level === 11 ? 'XI' : 'XII',
      avg: getAverageScore(filteredGrades),
    };
  });
}

/**
 * Get average score by class
 */
export function getAverageByClass(semesterId, gradeLevel) {
  let filteredClasses = classes;
  if (gradeLevel) {
    filteredClasses = classes.filter((c) => c.grade_level === gradeLevel);
  }

  return filteredClasses.map((cls) => {
    const studentIds = students.filter((s) => s.class_id === cls.id).map((s) => s.id);
    const filteredGrades = grades.filter(
      (g) => studentIds.includes(g.student_id) && (!semesterId || g.semester_id === semesterId)
    );
    const filteredAttendance = attendance.filter(
      (a) => studentIds.includes(a.student_id) && (!semesterId || a.semester_id === semesterId)
    );
    const studentCount = studentIds.length;
    const avg = getAverageScore(filteredGrades);
    const attPct = getAttendancePercentage(filteredAttendance);

    // Count students below standard (< 75)
    const belowStandard = studentIds.filter((sid) => {
      const sGrades = filteredGrades.filter((g) => g.student_id === sid);
      return getAverageScore(sGrades) < 75;
    }).length;

    return {
      ...cls,
      studentCount,
      avg,
      attendancePct: attPct,
      belowStandard,
      status: getStudentStatus(avg, attPct),
    };
  });
}

/**
 * Get trend data across semesters
 */
export function getScoreTrend(studentId, classId, gradeLevel) {
  const semesterIds = ['sem-2024-1', 'sem-2024-2', 'sem-2025-1'];
  const labels = ['Sem 1\n2024/2025', 'Sem 2\n2024/2025', 'Sem 1\n2025/2026'];

  return semesterIds.map((semId, i) => {
    let filteredGrades = grades.filter((g) => g.semester_id === semId);

    if (studentId) {
      filteredGrades = filteredGrades.filter((g) => g.student_id === studentId);
    } else if (classId) {
      const studentIds = students.filter((s) => s.class_id === classId).map((s) => s.id);
      filteredGrades = filteredGrades.filter((g) => studentIds.includes(g.student_id));
    } else if (gradeLevel) {
      const classIds = classes.filter((c) => c.grade_level === gradeLevel).map((c) => c.id);
      const studentIds = students.filter((s) => classIds.includes(s.class_id)).map((s) => s.id);
      filteredGrades = filteredGrades.filter((g) => studentIds.includes(g.student_id));
    }

    return {
      semester: labels[i],
      semesterId: semId,
      avg: getAverageScore(filteredGrades),
    };
  });
}

/**
 * Get attendance trend data across months for a semester
 */
export function getAttendanceTrend(semesterId, classId, gradeLevel) {
  let filteredAttendance = attendance.filter((a) => a.semester_id === semesterId);

  if (classId) {
    const studentIds = students.filter((s) => s.class_id === classId).map((s) => s.id);
    filteredAttendance = filteredAttendance.filter((a) => studentIds.includes(a.student_id));
  } else if (gradeLevel) {
    const classIds = classes.filter((c) => c.grade_level === gradeLevel).map((c) => c.id);
    const studentIds = students.filter((s) => classIds.includes(s.class_id)).map((s) => s.id);
    filteredAttendance = filteredAttendance.filter((a) => studentIds.includes(a.student_id));
  }

  // Group by month
  const monthGroups = {};
  filteredAttendance.forEach((a) => {
    if (!monthGroups[a.month]) {
      monthGroups[a.month] = [];
    }
    monthGroups[a.month].push(a);
  });

  return Object.entries(monthGroups).map(([month, records]) => ({
    month,
    percentage: getAttendancePercentage(records),
    ...getAttendanceSummary(records),
  }));
}

/**
 * Get attendance by class
 */
export function getAttendanceByClass(semesterId, gradeLevel) {
  let filteredClasses = classes;
  if (gradeLevel) {
    filteredClasses = classes.filter((c) => c.grade_level === gradeLevel);
  }

  return filteredClasses.map((cls) => {
    const studentIds = students.filter((s) => s.class_id === cls.id).map((s) => s.id);
    const filteredAtt = attendance.filter(
      (a) => studentIds.includes(a.student_id) && a.semester_id === semesterId
    );
    const summary = getAttendanceSummary(filteredAtt);
    const pct = getAttendancePercentage(filteredAtt);

    return {
      className: cls.name,
      classId: cls.id,
      ...summary,
      percentage: pct,
    };
  });
}

/**
 * Get average score per subject
 */
export function getAverageBySubject(semesterId, classId, gradeLevel, subjectsList) {
  return subjectsList.map((subject) => {
    let filteredGrades = grades.filter(
      (g) => g.subject_id === subject.id && g.semester_id === semesterId
    );

    if (classId) {
      const studentIds = students.filter((s) => s.class_id === classId).map((s) => s.id);
      filteredGrades = filteredGrades.filter((g) => studentIds.includes(g.student_id));
    } else if (gradeLevel) {
      const classIds = classes.filter((c) => c.grade_level === gradeLevel).map((c) => c.id);
      const studentIds = students.filter((s) => classIds.includes(s.class_id)).map((s) => s.id);
      filteredGrades = filteredGrades.filter((g) => studentIds.includes(g.student_id));
    }

    return {
      subject: subject.name,
      subjectId: subject.id,
      avg: getAverageScore(filteredGrades),
    };
  });
}

/**
 * Get score distribution for a set of grades
 */
export function getScoreDistribution(semesterId, classId, gradeLevel, subjectId) {
  let filteredGrades = grades.filter((g) => g.semester_id === semesterId);

  if (subjectId) {
    filteredGrades = filteredGrades.filter((g) => g.subject_id === subjectId);
  }
  if (classId) {
    const studentIds = students.filter((s) => s.class_id === classId).map((s) => s.id);
    filteredGrades = filteredGrades.filter((g) => studentIds.includes(g.student_id));
  } else if (gradeLevel) {
    const classIds = classes.filter((c) => c.grade_level === gradeLevel).map((c) => c.id);
    const studentIds = students.filter((s) => classIds.includes(s.class_id)).map((s) => s.id);
    filteredGrades = filteredGrades.filter((g) => studentIds.includes(g.student_id));
  }

  // Group by student and calculate average per student
  const studentAvgs = {};
  filteredGrades.forEach((g) => {
    if (!studentAvgs[g.student_id]) {
      studentAvgs[g.student_id] = [];
    }
    studentAvgs[g.student_id].push(g.score);
  });

  const ranges = [
    { label: '90-100', min: 90, max: 100, count: 0 },
    { label: '80-89', min: 80, max: 89, count: 0 },
    { label: '70-79', min: 70, max: 79, count: 0 },
    { label: '<70', min: 0, max: 69, count: 0 },
  ];

  Object.values(studentAvgs).forEach((scores) => {
    const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
    const range = ranges.find((r) => avg >= r.min && avg <= r.max);
    if (range) range.count++;
  });

  return ranges;
}

/**
 * Get overall attendance status distribution
 */
export function getAttendanceDistribution(semesterId) {
  const filteredAtt = attendance.filter((a) => a.semester_id === semesterId);
  const summary = getAttendanceSummary(filteredAtt);

  return [
    { label: 'Hadir', value: summary.hadir, color: '#10b981' },
    { label: 'Izin', value: summary.izin, color: '#3b82f6' },
    { label: 'Sakit', value: summary.sakit, color: '#f59e0b' },
    { label: 'Alpha', value: summary.alpha, color: '#ef4444' },
  ];
}

/**
 * Get percentage of students meeting the standard (avg >= 75)
 */
export function getStandardAchievement(semesterId, classId, gradeLevel) {
  let filteredStudents = students;

  if (classId) {
    filteredStudents = filteredStudents.filter((s) => s.class_id === classId);
  } else if (gradeLevel) {
    const classIds = classes.filter((c) => c.grade_level === gradeLevel).map((c) => c.id);
    filteredStudents = filteredStudents.filter((s) => classIds.includes(s.class_id));
  }

  let meetingStandard = 0;
  filteredStudents.forEach((student) => {
    const sGrades = grades.filter(
      (g) => g.student_id === student.id && g.semester_id === semesterId
    );
    if (getAverageScore(sGrades) >= 75) meetingStandard++;
  });

  return filteredStudents.length > 0
    ? Math.round((meetingStandard / filteredStudents.length) * 1000) / 10
    : 0;
}

/**
 * Compare current vs previous semester
 */
export function getSemesterComparison(currentSemId) {
  const semOrder = ['sem-2024-1', 'sem-2024-2', 'sem-2025-1'];
  const currentIdx = semOrder.indexOf(currentSemId);
  if (currentIdx <= 0) return null;

  const prevSemId = semOrder[currentIdx - 1];

  const currentGrades = grades.filter((g) => g.semester_id === currentSemId);
  const prevGrades = grades.filter((g) => g.semester_id === prevSemId);
  const currentAtt = attendance.filter((a) => a.semester_id === currentSemId);
  const prevAtt = attendance.filter((a) => a.semester_id === prevSemId);

  const currentAvg = getAverageScore(currentGrades);
  const prevAvg = getAverageScore(prevGrades);
  const currentAttPct = getAttendancePercentage(currentAtt);
  const prevAttPct = getAttendancePercentage(prevAtt);

  return {
    scoreDiff: Math.round((currentAvg - prevAvg) * 10) / 10,
    scoreChange: currentAvg > prevAvg ? 'up' : currentAvg < prevAvg ? 'down' : 'same',
    attendanceDiff: Math.round((currentAttPct - prevAttPct) * 10) / 10,
    attendanceChange: currentAttPct > prevAttPct ? 'up' : currentAttPct < prevAttPct ? 'down' : 'same',
  };
}

/**
 * Get student grades per subject for a semester
 */
export function getStudentSubjectScores(studentId, semesterId, subjectsList) {
  return subjectsList.map((subject) => {
    const grade = grades.find(
      (g) => g.student_id === studentId && g.subject_id === subject.id && g.semester_id === semesterId
    );
    return {
      subject: subject.name,
      subjectId: subject.id,
      score: grade ? grade.score : null,
    };
  });
}

/**
 * Get student attendance for a specific semester
 */
export function getStudentAttendance(studentId, semesterId) {
  return attendance.filter(
    (a) => a.student_id === studentId && a.semester_id === semesterId
  );
}
