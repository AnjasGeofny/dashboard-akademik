import { students } from './students';
import { currentAcademicYear } from './academicYears';

// Riwayat demo: kenaikan XI/XII diasumsikan tetap pada nomor rombel yang sama.
// Riwayat sebelum kelas X belum tersedia dalam data SMA ini.
const previousClasses = {
  'c-xi-1': 'c-x-1',
  'c-xi-2': 'c-x-2',
  'c-xii-1': 'c-xi-1',
  'c-xii-2': 'c-xi-2',
};

export const studentClassHistory = students.flatMap((student) => [
  {
    student_id: student.id,
    academic_year_id: currentAcademicYear,
    class_id: student.class_id,
  },
  ...(previousClasses[student.class_id] ? [{
    student_id: student.id,
    academic_year_id: 'ay-2024',
    class_id: previousClasses[student.class_id],
  }] : []),
]);
