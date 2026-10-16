import { students } from './students.js';

// Attendance data per student per semester, aggregated monthly
// status: hadir, izin, sakit, alpha

const months2024Ganjil = ['Jul 2024', 'Aug 2024', 'Sep 2024', 'Oct 2024', 'Nov 2024', 'Dec 2024'];
const months2024Genap = ['Jan 2025', 'Feb 2025', 'Mar 2025', 'Apr 2025', 'May 2025', 'Jun 2025'];
const months2025Ganjil = ['Jul 2025', 'Aug 2025', 'Sep 2025', 'Oct 2025', 'Nov 2025', 'Dec 2025'];

const semesterMonths = {
  'sem-2024-1': months2024Ganjil,
  'sem-2024-2': months2024Genap,
  'sem-2025-1': months2025Ganjil,
};

// Student attendance profiles (percentage of attendance quality)
const attendanceProfiles = {
  's-001': 0.92, 's-002': 0.96, 's-003': 0.72, 's-004': 0.98, 's-005': 0.65,
  's-006': 0.94, 's-007': 0.88, 's-008': 0.97, 's-009': 0.85, 's-010': 0.91,
  's-011': 0.70, 's-012': 0.95, 's-013': 0.86, 's-014': 0.93, 's-015': 0.89,
  's-016': 0.98, 's-017': 0.75, 's-018': 0.96, 's-019': 0.68, 's-020': 0.95,
  's-021': 0.87, 's-022': 0.94, 's-023': 0.82, 's-024': 0.97, 's-025': 0.73,
  's-026': 0.93, 's-027': 0.88, 's-028': 0.99, 's-029': 0.84, 's-030': 0.96,
  's-031': 0.60, 's-032': 0.97, 's-033': 0.90, 's-034': 0.98, 's-035': 0.78,
  's-036': 0.93, 's-037': 0.66, 's-038': 0.95, 's-039': 0.86, 's-040': 0.97,
  's-041': 0.71, 's-042': 0.94,
};

let seed = 123;
function seededRandom() {
  seed = (seed * 16807 + 0) % 2147483647;
  return (seed - 1) / 2147483646;
}

const attendanceData = [];
let attId = 1;
const workingDaysPerMonth = 22;

students.forEach((student) => {
  const profile = attendanceProfiles[student.id] || 0.85;

  Object.entries(semesterMonths).forEach(([semId, months]) => {
    months.forEach((month) => {
      const totalDays = workingDaysPerMonth;
      const absentDays = Math.round((1 - profile) * totalDays + (seededRandom() - 0.5) * 4);
      const actualAbsent = Math.max(0, Math.min(totalDays - 1, absentDays));

      // Distribute absent days among izin, sakit, alpha
      let izin = 0, sakit = 0, alpha = 0;
      for (let i = 0; i < actualAbsent; i++) {
        const r = seededRandom();
        if (r < 0.35) izin++;
        else if (r < 0.70) sakit++;
        else alpha++;
      }

      const hadir = totalDays - izin - sakit - alpha;

      attendanceData.push({
        id: `att-${String(attId).padStart(4, '0')}`,
        student_id: student.id,
        semester_id: semId,
        month: month,
        total_days: totalDays,
        hadir: Math.max(0, hadir),
        izin,
        sakit,
        alpha,
      });
      attId++;
    });
  });
});

export const attendance = attendanceData;
