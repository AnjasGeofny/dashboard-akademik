import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useFilters } from '../context/FilterContext';
import { Users, Award, CalendarCheck, AlertTriangle, ArrowUpRight, CalendarDays } from 'lucide-react';
import { students } from '../data/students';
import { academicYears, semesters } from '../data/academicYears';
import {
  getStudentsNeedingAttention,
  getMonitoringSummary,
  getAverageByGradeLevel,
  getAverageByClass,
  getScoreTrend,
  getAttendanceDistribution,
  getAverageScore,
  getAttendancePercentage,
  getSemesterComparison,
} from '../utils/calculations';
import { grades } from '../data/grades';
import { attendance } from '../data/attendance';
import KPICard from '../components/cards/KPICard';
import ChartContainer from '../components/charts/ChartContainer';
import LineChart from '../components/charts/LineChart';
import BarChart from '../components/charts/BarChart';
import DonutChart from '../components/charts/DonutChart';
import DataTable from '../components/tables/DataTable';
import StatusBadge from '../components/tables/StatusBadge';

export default function Overview() {
  const { filters, updateFilter } = useFilters();
  const navigate = useNavigate();
  const semesterId = filters.semester;

  const availableSemesters = semesters.filter((semester) => semester.academic_year_id === filters.academicYear);
  const studentsAttention = useMemo(() => getStudentsNeedingAttention(semesterId), [semesterId]);
  const monitoring = useMemo(() => getMonitoringSummary(semesterId), [semesterId]);
  const comparison = useMemo(() => getSemesterComparison(semesterId), [semesterId]);

  // Perhitungan KPI
  const totalStudents = students.length;
  const semGrades = useMemo(() => grades.filter((g) => g.semester_id === semesterId), [semesterId]);
  const semAtt = useMemo(() => attendance.filter((a) => a.semester_id === semesterId), [semesterId]);
  const avgScore = useMemo(() => getAverageScore(semGrades), [semGrades]);
  const attPct = useMemo(() => getAttendancePercentage(semAtt), [semAtt]);

  // Data chart
  const gradeLevelData = useMemo(() => getAverageByGradeLevel(semesterId), [semesterId]);
  const classData = useMemo(() => getAverageByClass(semesterId), [semesterId]);
  const trendData = useMemo(() => getScoreTrend(), []);
  const attendanceDist = useMemo(() => getAttendanceDistribution(semesterId), [semesterId]);

  const classChartData = useMemo(
    () => classData.map((c) => ({ label: c.name, avg: c.avg })),
    [classData]
  );

  const attentionColumns = [
    { key: 'name', label: 'Nama Siswa' },
    { key: 'className', label: 'Kelas' },
    { key: 'avgScore', label: 'Rata-rata', render: (v) => v?.toFixed(1) },
    { key: 'attendancePct', label: 'Kehadiran', render: (v) => `${v}%` },
    {
      key: 'status',
      label: 'Status',
      render: (v) => <StatusBadge status={v} />,
      sortable: false,
    },
  ];

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-2xl bg-primary p-6 sm:p-8 text-white">
        <div className="relative flex flex-col xl:flex-row xl:items-center justify-between gap-6">
          <div className="max-w-xl">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent-light">SMA Patra Dharma · Monitoring Akademik</p>
            <h1 className="mt-3 text-2xl sm:text-3xl font-semibold tracking-tight">Ringkasan Akademik</h1>
            <p className="mt-2 text-sm leading-relaxed text-blue-100">Pantau perkembangan nilai, kehadiran, dan siswa yang membutuhkan pendampingan dalam satu tempat.</p>
          </div>
          <Link to="/students" className="inline-flex min-h-11 w-fit shrink-0 items-center gap-2 rounded-xl bg-white px-4 py-3 text-xs font-semibold text-primary hover:bg-primary-50 transition-colors">
            Monitoring siswa <ArrowUpRight size={16} />
          </Link>
        </div>
      </section>

      <section aria-label="Pilih periode laporan" className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-primary-50 p-2.5 text-primary"><CalendarDays size={18} /></div>
          <div>
            <h2 className="text-sm font-semibold">Periode laporan</h2>
            <p className="text-xs text-text-secondary mt-0.5">Ringkasan seluruh kelas</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-[11px] font-medium text-text-secondary">
            Tahun ajaran
            <select value={filters.academicYear} onChange={(event) => updateFilter('academicYear', event.target.value)} className="mt-1 block h-11 w-full rounded-lg border border-border bg-bg px-3 text-xs text-text-primary">
              {academicYears.map((year) => <option key={year.id} value={year.id}>{year.name}</option>)}
            </select>
          </label>
          <label className="text-[11px] font-medium text-text-secondary">
            Semester
            <select value={semesterId} onChange={(event) => updateFilter('semester', event.target.value)} className="mt-1 block h-11 w-full rounded-lg border border-border bg-bg px-3 text-xs text-text-primary">
              {availableSemesters.map((semester) => <option key={semester.id} value={semester.id}>{semester.name}</option>)}
            </select>
          </label>
        </div>
      </section>

      {/* Kartu KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KPICard
          title="Total Siswa"
          value={totalStudents}
          icon={Users}
          color="primary"
          subtitle="Siswa terdaftar di sekolah"
        />
        <KPICard
          title="Rata-rata Nilai"
          value={avgScore.toFixed(1)}
          icon={Award}
          color="accent"
          change={comparison?.scoreDiff}
          changeLabel="dari semester sebelumnya"
        />
        <KPICard
          title="Persentase Kehadiran"
          value={`${attPct}%`}
          icon={CalendarCheck}
          color="success"
          change={comparison?.attendanceDiff}
          changeLabel="dari semester sebelumnya"
        />
        <KPICard
          title="Perlu Perhatian"
          value={monitoring.perhatian}
          icon={AlertTriangle}
          color="danger"
          subtitle={`${monitoring.total} siswa dipantau`}
        />
      </div>

      {/* Baris chart 1 */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <ChartContainer title="Tren Rata-rata Nilai Akademik" subtitle="Perkembangan nilai per semester">
          <LineChart data={trendData} xKey="semester" yKey="avg" yLabel="Rata-rata Nilai" color="#003572" />
        </ChartContainer>
        <ChartContainer title="Rata-rata Nilai per Tingkat" subtitle="Perbandingan antar tingkat kelas">
          <BarChart
            data={gradeLevelData}
            xKey="label"
            yKey="avg"
            color="#0055a4"
            yLabel="Rata-rata Nilai"
          />
        </ChartContainer>
      </div>

      {/* Baris chart 2 */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="min-w-0 xl:col-span-2">
          <ChartContainer title="Performa Akademik per Kelas" subtitle="Rata-rata nilai per kelas">
            <BarChart
              data={classChartData}
              xKey="label"
              yKey="avg"
              color={(d, i) => {
                const colors = ['#003572', '#0055a4', '#2b7dd6', '#f5b731', '#d99a0b', '#059669'];
                return colors[i % colors.length];
              }}
              yLabel="Rata-rata"
            />
          </ChartContainer>
        </div>
        <ChartContainer title="Status Kehadiran Siswa" subtitle="Distribusi kehadiran periode terpilih" height={280}>
          <DonutChart data={attendanceDist} />
        </ChartContainer>
      </div>

      {/* Tabel siswa perlu perhatian */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-sm font-semibold text-text-primary">Siswa yang Memerlukan Perhatian</h2>
            <p className="mt-1 text-xs text-text-secondary">Pilih siswa untuk melihat detail nilai dan kehadirannya.</p>
          </div>
          <Link to="/students" className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-primary hover:bg-primary-50">Lihat semua siswa <ArrowUpRight size={15} /></Link>
        </div>
        <DataTable
          columns={attentionColumns}
          data={studentsAttention}
          onRowClick={(row) => navigate(`/students/${row.id}`)}
          emptyMessage="Tidak ada siswa yang memerlukan perhatian saat ini"
        />
      </div>
    </div>
  );
}
