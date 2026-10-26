import { useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useFilters } from '../context/FilterContext';
import { ArrowLeft, Award, CalendarCheck, AlertTriangle } from 'lucide-react';
import { students } from '../data/students';
import { classes } from '../data/classes';
import { subjects } from '../data/subjects';
import { currentSemester } from '../data/academicYears';
import {
  getEnrichedStudents,
  getScoreTrend,
  getStudentSubjectScores,
  getStudentAttendance,
  getAttendanceSummary,
  getStudentSemesterHistory,
} from '../utils/calculations';
import KPICard from '../components/cards/KPICard';
import ChartContainer from '../components/charts/ChartContainer';
import LineChart from '../components/charts/LineChart';
import BarChart from '../components/charts/BarChart';
import StudentAttendanceCard from '../components/cards/StudentAttendanceCard';
import StatusBadge from '../components/tables/StatusBadge';
import StudentAvatar from '../components/cards/StudentAvatar';
import StudentSemesterFilter from '../components/filters/StudentSemesterFilter';
import StudentSemesterHistory from '../components/tables/StudentSemesterHistory';

export default function StudentDetail() {
  const { studentId } = useParams();
  const { filters } = useFilters();
  const navigate = useNavigate();
  const semesterId = filters.semester || currentSemester;

  const student = students.find((s) => s.id === studentId);
  const cls = classes.find((c) => c.id === student?.class_id);
  const history = useMemo(() => getStudentSemesterHistory(studentId), [studentId]);
  const selectedPeriod = history.find((entry) => entry.semesterId === semesterId);

  const enriched = useMemo(
    () => getEnrichedStudents(semesterId).find((s) => s.id === studentId),
    [semesterId, studentId]
  );

  const trendData = useMemo(
    () => getScoreTrend(studentId),
    [studentId]
  );

  const subjectScores = useMemo(
    () => getStudentSubjectScores(studentId, semesterId, subjects).filter((s) => s.score !== null),
    [studentId, semesterId]
  );

  const attRecords = useMemo(
    () => getStudentAttendance(studentId, semesterId),
    [studentId, semesterId]
  );

  const attSummary = useMemo(() => getAttendanceSummary(attRecords), [attRecords]);

  if (!student || !enriched) {
    return (
      <div className="text-center py-12 text-text-muted">
        <p>Siswa tidak ditemukan</p>
        <Link to="/students" className="text-primary text-sm mt-2 inline-block">Kembali</Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Tombol kembali */}
      <button
        onClick={() => navigate(-1)}
        className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm text-text-secondary hover:text-primary hover:bg-primary-50 transition-colors"
      >
        <ArrowLeft size={16} />
        Kembali
      </button>

      {/* Profil siswa */}
      <div className="bg-card rounded-xl border border-border p-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <StudentAvatar student={student} size="lg" />
          <div className="flex-1">
            <h2 className="text-xl font-bold text-text-primary">{student.name}</h2>
            <p className="text-sm text-text-secondary">
              Kelas saat ini {cls?.name} • NIS: {student.nis}
            </p>
          </div>
          {selectedPeriod?.status && <StatusBadge status={selectedPeriod.status} />}
        </div>
      </div>

      <StudentSemesterFilter semesterId={semesterId} history={history} />
      {!selectedPeriod?.hasData ? (
        <p className="py-8 text-center text-sm text-text-secondary">Nilai dan kehadiran pada semester ini belum tersedia.</p>
      ) : <>
      {/* Kartu KPI */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard title="Rata-rata Nilai" value={enriched.avgScore.toFixed(1)} icon={Award} color="primary" />
        <KPICard title="Nilai Tertinggi" value={enriched.highestScore} icon={Award} color="success" />
        <KPICard title="Kehadiran" value={`${enriched.attendancePct}%`} icon={CalendarCheck} color="accent" />
        <KPICard
          title="Status"
          value={enriched.status}
          icon={AlertTriangle}
          color={enriched.status === 'Baik' ? 'success' : enriched.status === 'Perlu Dipantau' ? 'warning' : 'danger'}
        />
      </div>

      {/* Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartContainer title="Perkembangan Nilai" subtitle="Rata-rata nilai per semester">
          <LineChart data={trendData} xKey="semester" yKey="avg" yLabel="Rata-rata Nilai" />
        </ChartContainer>
        <StudentAttendanceCard summary={attSummary} semesterLabel={selectedPeriod?.label} />
      </div>

      <ChartContainer title="Nilai per Mata Pelajaran" subtitle={selectedPeriod?.label} height={320}>
        <BarChart
          data={subjectScores}
          xKey="subject"
          yKey="score"
          color={(d) => d.score >= 75 ? '#2d5a8e' : '#ef4444'}
          yLabel="Nilai"
        />
      </ChartContainer>
      </>}
      <StudentSemesterHistory history={history} semesterId={semesterId} />
    </div>
  );
}
