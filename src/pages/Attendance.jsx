import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFilters } from '../context/FilterContext';
import { CalendarCheck, UserCheck, Clock, AlertCircle, XCircle } from 'lucide-react';
import { students } from '../data/students';
import { classes } from '../data/classes';
import { attendance as attendanceData } from '../data/attendance';
import {
  getAttendancePercentage,
  getAttendanceSummary,
  getAttendanceTrend,
  getAttendanceByClass,
  getEnrichedStudents,
} from '../utils/calculations';
import KPICard from '../components/cards/KPICard';
import FilterBar from '../components/filters/FilterBar';
import ChartContainer from '../components/charts/ChartContainer';
import LineChart from '../components/charts/LineChart';
import BarChart from '../components/charts/BarChart';
import StackedBarChart from '../components/charts/StackedBarChart';
import DataTable from '../components/tables/DataTable';

export default function Attendance() {
  const { filters } = useFilters();
  const navigate = useNavigate();
  const { semester: semesterId, classId, gradeLevel } = filters;

  // Filter data kehadiran sesuai filter aktif
  const filteredAtt = useMemo(() => {
    let fa = attendanceData.filter((a) => a.semester_id === semesterId);
    if (classId) {
      const sIds = students.filter((s) => s.class_id === classId).map((s) => s.id);
      fa = fa.filter((a) => sIds.includes(a.student_id));
    } else if (gradeLevel) {
      const cIds = classes.filter((c) => c.grade_level === Number(gradeLevel)).map((c) => c.id);
      const sIds = students.filter((s) => cIds.includes(s.class_id)).map((s) => s.id);
      fa = fa.filter((a) => sIds.includes(a.student_id));
    }
    return fa;
  }, [semesterId, classId, gradeLevel]);

  // KPI
  const attPct = useMemo(() => getAttendancePercentage(filteredAtt), [filteredAtt]);
  const summary = useMemo(() => getAttendanceSummary(filteredAtt), [filteredAtt]);

  // Charts
  const trendData = useMemo(
    () => getAttendanceTrend(semesterId, classId, gradeLevel ? Number(gradeLevel) : null),
    [semesterId, classId, gradeLevel]
  );
  const classBars = useMemo(
    () => getAttendanceByClass(semesterId, gradeLevel ? Number(gradeLevel) : null),
    [semesterId, gradeLevel]
  );
  const stackedData = useMemo(
    () => classBars.map((c) => ({
      className: c.className,
      hadir: c.hadir,
      izin: c.izin,
      sakit: c.sakit,
      alpha: c.alpha,
    })),
    [classBars]
  );

  // Siswa dengan kehadiran rendah
  const enrichedStudents = useMemo(() => {
    let es = getEnrichedStudents(semesterId);
    if (classId) es = es.filter((s) => s.class_id === classId);
    else if (gradeLevel) es = es.filter((s) => s.gradeLevel === Number(gradeLevel));
    return es.filter((s) => s.attendancePct < 90).sort((a, b) => a.attendancePct - b.attendancePct);
  }, [semesterId, classId, gradeLevel]);

  const columns = [
    { key: 'name', label: 'Nama Siswa' },
    { key: 'className', label: 'Kelas' },
    { key: 'hadir_count', label: 'Hadir', render: (_, row) => row.attendanceSummary?.hadir || 0, sortable: false },
    { key: 'izin_count', label: 'Izin', render: (_, row) => row.attendanceSummary?.izin || 0, sortable: false },
    { key: 'sakit_count', label: 'Sakit', render: (_, row) => row.attendanceSummary?.sakit || 0, sortable: false },
    { key: 'alpha_count', label: 'Alpha', render: (_, row) => row.attendanceSummary?.alpha || 0, sortable: false },
    {
      key: 'attendancePct',
      label: 'Kehadiran',
      render: (v) => (
        <span className={`font-medium ${v < 75 ? 'text-danger' : v < 85 ? 'text-amber-700' : 'text-green-700'}`}>
          {v}%
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-primary">Kehadiran siswa</h1>
        <p className="mt-2 text-xs text-text-secondary">Lihat rekap kehadiran dan siswa yang perlu ditindaklanjuti.</p>
      </div>
      <FilterBar showSubject={false} showClass showGradeLevel />

      {/* Kartu KPI */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <KPICard title="Kehadiran" value={`${attPct}%`} icon={CalendarCheck} color="primary" />
        <KPICard title="Total Hadir" value={summary.hadir.toLocaleString()} icon={UserCheck} color="success" />
        <KPICard title="Total Izin" value={summary.izin.toLocaleString()} icon={Clock} color="accent" />
        <KPICard title="Total Sakit" value={summary.sakit.toLocaleString()} icon={AlertCircle} color="warning" />
        <KPICard title="Total Alpha" value={summary.alpha.toLocaleString()} icon={XCircle} color="danger" />
      </div>

      {/* Baris chart 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartContainer title="Tren Kehadiran Siswa" subtitle="Persentase kehadiran per bulan">
          <LineChart data={trendData} xKey="month" yKey="percentage" color="#003572" yLabel="Kehadiran (%)" />
        </ChartContainer>
        <ChartContainer title="Kehadiran Berdasarkan Kelas" subtitle="Persentase kehadiran per kelas">
          <BarChart data={classBars} xKey="className" yKey="percentage" color="#003572" yLabel="Kehadiran (%)" />
        </ChartContainer>
      </div>

      {/* Chart batang bertumpuk */}
      <ChartContainer title="Status Kehadiran per Kelas" subtitle="Distribusi hadir, izin, sakit, alpha" height={320}>
        <StackedBarChart data={stackedData} xKey="className" />
      </ChartContainer>

      {/* Tabel */}
      <div>
        <h3 className="text-sm font-semibold text-text-primary mb-3">Siswa dengan Kehadiran Rendah</h3>
        <DataTable
          columns={columns}
          data={enrichedStudents}
          onRowClick={(row) => navigate(`/students/${row.id}`)}
          emptyMessage="Tidak ada siswa dengan kehadiran rendah"
        />
      </div>
    </div>
  );
}
