import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useFilters } from '../context/FilterContext';
import { Users, Award, CalendarCheck, AlertTriangle, ArrowRight } from 'lucide-react';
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
      <section aria-label="Ringkasan dan periode laporan" className="flex flex-col gap-5 border-b border-border pb-6 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-primary">Ringkasan akademik</h1>
          <p className="mt-2 text-xs sm:text-sm text-text-secondary">Nilai dan kehadiran seluruh kelas, per semester.</p>
        </div>
        <div className="grid grid-cols-2 gap-3 xl:min-w-80">
          <label className="text-[11px] font-medium text-text-secondary">
            Tahun ajaran
            <select value={filters.academicYear} onChange={(event) => updateFilter('academicYear', event.target.value)} className="mt-1 block h-11 w-full rounded-md border border-border bg-card px-3 text-xs text-text-primary">
              {academicYears.map((year) => <option key={year.id} value={year.id}>{year.name}</option>)}
            </select>
          </label>
          <label className="text-[11px] font-medium text-text-secondary">
            Semester
            <select value={semesterId} onChange={(event) => updateFilter('semester', event.target.value)} className="mt-1 block h-11 w-full rounded-md border border-border bg-card px-3 text-xs text-text-primary">
              {availableSemesters.map((semester) => <option key={semester.id} value={semester.id}>{semester.name}</option>)}
            </select>
          </label>
        </div>
      </section>

      {/* Kartu KPI */}
      <div className="report-metrics grid grid-cols-2 xl:grid-cols-4 rounded-lg border border-border bg-card">
        <KPICard
          inline
          title="Total Siswa"
          value={totalStudents}
          icon={Users}
          color="primary"
          subtitle="Siswa terdaftar di sekolah"
        />
        <KPICard
          inline
          title="Rata-rata Nilai"
          value={avgScore.toFixed(1)}
          icon={Award}
          color="accent"
          change={comparison?.scoreDiff}
          changeLabel="dari semester sebelumnya"
        />
        <KPICard
          inline
          title="Persentase Kehadiran"
          value={`${attPct}%`}
          icon={CalendarCheck}
          color="success"
          change={comparison?.attendanceDiff}
          changeLabel="dari semester sebelumnya"
        />
        <KPICard
          inline
          title="Perlu Perhatian"
          value={monitoring.perhatian}
          icon={AlertTriangle}
          color="danger"
          subtitle={`${monitoring.total} siswa dipantau`}
        />
      </div>

      <div className="flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <AlertTriangle size={18} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
          <p className="text-xs leading-relaxed text-text-secondary">
            <span className="font-semibold text-text-primary">{monitoring.perhatian} siswa perlu perhatian.</span>{' '}
            {monitoring.dipantau} siswa lainnya perlu dipantau pada semester ini.
          </p>
        </div>
        <Link to="/students" className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-md border border-border bg-card px-3 text-xs font-medium text-primary hover:border-primary">
          Buka monitoring <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>

      {/* Baris chart 1 */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] gap-5">
        <ChartContainer title="Tren Rata-rata Nilai Akademik" subtitle="Perkembangan nilai per semester">
          <LineChart data={trendData} xKey="semester" yKey="avg" yLabel="Rata-rata Nilai" color="var(--color-primary)" />
        </ChartContainer>
        <ChartContainer title="Rata-rata Nilai per Tingkat" subtitle="Perbandingan antar tingkat kelas">
          <BarChart
            data={gradeLevelData}
            xKey="label"
            yKey="avg"
            color="var(--color-primary-light)"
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
              color="var(--color-primary)"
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
          <Link to="/students" className="inline-flex min-h-11 items-center rounded-md px-3 py-2 text-xs font-medium text-primary underline underline-offset-4 hover:bg-primary-50">Lihat semua siswa</Link>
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
