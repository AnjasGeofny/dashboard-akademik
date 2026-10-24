import { useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { useFilters } from '../context/FilterContext';
import { User, Award, CalendarCheck, AlertTriangle, BookOpen, Clock, CircleCheck, TriangleAlert } from 'lucide-react';
import { students } from '../data/students';
import { classes } from '../data/classes';
import { subjects } from '../data/subjects';
import {
  getEnrichedStudents,
  getScoreTrend,
  getStudentSubjectScores,
  getStudentAttendance,
  getAttendanceSummary,
  getStudentStatus,
} from '../utils/calculations';
import KPICard from '../components/cards/KPICard';
import ChartContainer from '../components/charts/ChartContainer';
import LineChart from '../components/charts/LineChart';
import BarChart from '../components/charts/BarChart';
import DonutChart from '../components/charts/DonutChart';
import StatusBadge from '../components/tables/StatusBadge';

export default function ParentDashboard() {
  const { user } = useAuth();
  const { filters } = useFilters();
  const semesterId = filters.semester;

  // Ambil data siswa; akun siswa bisa diakses oleh siswa maupun orang tua
  const childId = user?.student_ids?.[0];
  const child = students.find((s) => s.id === childId);
  const cls = classes.find((c) => c.id === child?.class_id);

  const enriched = useMemo(
    () => getEnrichedStudents(semesterId).find((s) => s.id === childId),
    [semesterId, childId]
  );

  const trendData = useMemo(
    () => getScoreTrend(childId),
    [childId]
  );

  const subjectScores = useMemo(
    () => childId ? getStudentSubjectScores(childId, semesterId, subjects).filter((s) => s.score !== null) : [],
    [childId, semesterId]
  );

  const attRecords = useMemo(
    () => childId ? getStudentAttendance(childId, semesterId) : [],
    [childId, semesterId]
  );
  const attSummary = useMemo(() => getAttendanceSummary(attRecords), [attRecords]);

  const attendanceDonut = useMemo(() => [
    { label: 'Hadir', value: attSummary.hadir, color: '#10b981' },
    { label: 'Izin', value: attSummary.izin, color: '#3b82f6' },
    { label: 'Sakit', value: attSummary.sakit, color: '#f59e0b' },
    { label: 'Alpha', value: attSummary.alpha, color: '#ef4444' },
  ], [attSummary]);

  // Aspek yang perlu dipantau
  const weakSubjects = useMemo(
    () => subjectScores.filter((s) => s.score < 75).sort((a, b) => a.score - b.score),
    [subjectScores]
  );

  if (!child || !enriched) {
    return (
      <div className="text-center py-12 text-text-muted">
        <p>Data anak tidak ditemukan</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Sambutan */}
      <div className="bg-card rounded-xl border border-border p-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-accent/10 flex items-center justify-center">
            <User size={28} className="text-amber-700" />
          </div>
          <div className="flex-1">
            <p className="text-sm text-text-secondary">Selamat datang!</p>
            <h2 className="text-xl font-bold text-text-primary">{child.name}</h2>
            <p className="text-sm text-text-secondary mt-0.5">
              Kelas {cls?.name} • NIS: {child.nis}
            </p>
          </div>
          <StatusBadge status={enriched.status} />
        </div>
      </div>

      {/* Kartu KPI */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard title="Rata-rata Nilai" value={enriched.avgScore.toFixed(1)} icon={Award} color="primary" />
        <KPICard title="Nilai Tertinggi" value={enriched.highestScore} icon={Award} color="success" />
        <KPICard title="Kehadiran" value={`${enriched.attendancePct}%`} icon={CalendarCheck} color="accent" />
        <KPICard
          title="Status Monitoring"
          value={enriched.status}
          icon={AlertTriangle}
          color={enriched.status === 'Baik' ? 'success' : enriched.status === 'Perlu Dipantau' ? 'warning' : 'danger'}
        />
      </div>

      {/* Ringkasan akademik */}
      <div className="bg-card rounded-xl border border-border p-6">
        <div className="flex items-center gap-2 mb-4">
          <BookOpen size={18} className="text-primary" />
          <h3 className="text-sm font-semibold text-text-primary">Ringkasan Akademik</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 bg-bg rounded-lg">
            <p className="text-xs text-text-secondary">Rata-rata Nilai</p>
            <p className="text-2xl font-bold text-text-primary mt-1">{enriched.avgScore.toFixed(1)}</p>
            <p className={`mt-1 flex items-center gap-1.5 text-xs font-medium ${enriched.avgScore >= 75 ? 'text-green-700' : 'text-amber-700'}`}>
              {enriched.avgScore >= 75
                ? <><CircleCheck size={14} /> Di atas standar minimum</>
                : <><TriangleAlert size={14} /> Di bawah standar minimum (75)</>}
            </p>
          </div>
          <div className="p-4 bg-bg rounded-lg">
            <p className="text-xs text-text-secondary">Nilai Tertinggi</p>
            <p className="text-2xl font-bold text-success mt-1">{enriched.highestScore}</p>
            <p className="text-xs text-text-muted mt-1">
              {subjectScores.find((s) => s.score === enriched.highestScore)?.subject || '-'}
            </p>
          </div>
          <div className="p-4 bg-bg rounded-lg">
            <p className="text-xs text-text-secondary">Nilai Terendah</p>
            <p className="text-2xl font-bold text-danger mt-1">{enriched.lowestScore}</p>
            <p className="text-xs text-text-muted mt-1">
              {subjectScores.find((s) => s.score === enriched.lowestScore)?.subject || '-'}
            </p>
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartContainer title="Perkembangan Nilai" subtitle="Rata-rata nilai per semester">
          <LineChart data={trendData} xKey="semester" yKey="avg" yLabel="Rata-rata Nilai" />
        </ChartContainer>
        <ChartContainer title="Rekap Kehadiran" subtitle="Distribusi kehadiran semester ini" height={280}>
          <DonutChart data={attendanceDonut} />
        </ChartContainer>
      </div>

      <ChartContainer title="Nilai per Mata Pelajaran" subtitle="Semester saat ini" height={320}>
        <BarChart
          data={subjectScores}
          xKey="subject"
          yKey="score"
          color={(d) => d.score >= 75 ? '#2d5a8e' : '#ef4444'}
          yLabel="Nilai"
        />
      </ChartContainer>

      {/* Ringkasan kehadiran */}
      <div className="bg-card rounded-xl border border-border p-6">
        <div className="flex items-center gap-2 mb-4">
          <Clock size={18} className="text-amber-700" />
          <h3 className="text-sm font-semibold text-text-primary">Ringkasan Kehadiran</h3>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="text-center p-3 bg-success-light/50 rounded-lg">
            <p className="text-2xl font-bold text-green-700">{attSummary.hadir}</p>
            <p className="text-xs text-green-700 mt-1">Hadir</p>
          </div>
          <div className="text-center p-3 bg-primary-50 rounded-lg">
            <p className="text-2xl font-bold text-primary">{attSummary.izin}</p>
            <p className="text-xs text-primary-light mt-1">Izin</p>
          </div>
          <div className="text-center p-3 bg-warning-light/50 rounded-lg">
            <p className="text-2xl font-bold text-amber-700">{attSummary.sakit}</p>
            <p className="text-xs text-amber-700 mt-1">Sakit</p>
          </div>
          <div className="text-center p-3 bg-danger-light/50 rounded-lg">
            <p className="text-2xl font-bold text-red-700">{attSummary.alpha}</p>
            <p className="text-xs text-red-600 mt-1">Alpha</p>
          </div>
        </div>
      </div>

      {/* Aspek yang perlu dipantau */}
      {weakSubjects.length > 0 && (
        <div className="bg-card rounded-xl border border-border p-6">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle size={18} className="text-warning" />
            <h3 className="text-sm font-semibold text-text-primary">Area yang Perlu Diperhatikan</h3>
          </div>
          <p className="text-sm text-text-secondary mb-3">
            Mata pelajaran berikut memiliki nilai di bawah standar minimum (75).
            Pertimbangkan untuk memberikan perhatian lebih atau bimbingan tambahan.
          </p>
          <div className="space-y-2">
            {weakSubjects.map((s) => (
              <div key={s.subjectId} className="flex items-center justify-between p-3 bg-danger-light/30 rounded-lg">
                <span className="text-sm font-medium text-text-primary">{s.subject}</span>
                <span className="text-sm font-bold text-danger">{s.score}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
