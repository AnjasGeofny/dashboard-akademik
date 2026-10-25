import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFilters } from '../context/FilterContext';
import { Award, TrendingUp, TrendingDown, Target } from 'lucide-react';
import { grades } from '../data/grades';
import { students } from '../data/students';
import { classes } from '../data/classes';
import {
  getAverageByClass,
  getAverageScore,
  getAttendancePercentage,
  getStandardAchievement,
} from '../utils/calculations';
import { attendance } from '../data/attendance';
import KPICard from '../components/cards/KPICard';
import FilterBar from '../components/filters/FilterBar';
import ChartContainer from '../components/charts/ChartContainer';
import HorizontalBarChart from '../components/charts/HorizontalBarChart';
import BarChart from '../components/charts/BarChart';
import DataTable from '../components/tables/DataTable';
import StatusBadge from '../components/tables/StatusBadge';

export default function ClassPerformance() {
  const { filters } = useFilters();
  const navigate = useNavigate();
  const { semester: semesterId, gradeLevel } = filters;

  const classData = useMemo(
    () => getAverageByClass(semesterId, gradeLevel ? Number(gradeLevel) : null),
    [semesterId, gradeLevel]
  );

  // KPI
  const allGrades = useMemo(() => {
    let fg = grades.filter((g) => g.semester_id === semesterId);
    if (gradeLevel) {
      const cIds = classes.filter((c) => c.grade_level === Number(gradeLevel)).map((c) => c.id);
      const sIds = students.filter((s) => cIds.includes(s.class_id)).map((s) => s.id);
      fg = fg.filter((g) => sIds.includes(g.student_id));
    }
    return fg;
  }, [semesterId, gradeLevel]);
  const schoolAvg = useMemo(() => getAverageScore(allGrades), [allGrades]);

  const sortedByAvg = useMemo(() => [...classData].sort((a, b) => b.avg - a.avg), [classData]);
  const bestClass = sortedByAvg[0];
  const worstClass = sortedByAvg[sortedByAvg.length - 1];

  const standardPct = useMemo(
    () => getStandardAchievement(semesterId, null, gradeLevel ? Number(gradeLevel) : null),
    [semesterId, gradeLevel]
  );

  // Data chart
  const rankingData = useMemo(
    () => classData.map((c) => ({ label: c.name, avg: c.avg })),
    [classData]
  );

  const comparisonData = useMemo(
    () => classData.map((c) => ({ label: c.name, nilai: c.avg, kehadiran: c.attendancePct })),
    [classData]
  );

  // Kolom tabel
  const columns = [
    { key: 'name', label: 'Kelas' },
    { key: 'studentCount', label: 'Jumlah Siswa' },
    { key: 'avg', label: 'Rata-rata Nilai', render: (v) => v?.toFixed(1) },
    { key: 'attendancePct', label: 'Kehadiran', render: (v) => `${v}%` },
    { key: 'belowStandard', label: 'Di Bawah Standar' },
    { key: 'status', label: 'Status', render: (v) => <StatusBadge status={v} />, sortable: false },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-primary">Performa kelas</h1>
        <p className="mt-2 text-xs text-text-secondary">Bandingkan nilai dan kehadiran antarkelas pada periode terpilih.</p>
      </div>
      <FilterBar showSubject={false} showClass={false} showGradeLevel />

      {/* Kartu KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard title="Rata-rata Sekolah" value={schoolAvg.toFixed(1)} icon={Award} color="primary" />
        <KPICard
          title="Kelas Tertinggi"
          value={bestClass?.name || '-'}
          icon={TrendingUp}
          color="success"
          subtitle={bestClass ? `Rata-rata: ${bestClass.avg.toFixed(1)}` : ''}
        />
        <KPICard
          title="Kelas Terendah"
          value={worstClass?.name || '-'}
          icon={TrendingDown}
          color="danger"
          subtitle={worstClass ? `Rata-rata: ${worstClass.avg.toFixed(1)}` : ''}
        />
        <KPICard title="Mencapai Standar" value={`${standardPct}%`} icon={Target} color="accent" subtitle="≥ 75 rata-rata" />
      </div>

      {/* Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartContainer title="Ranking Performa Kelas" subtitle="Berdasarkan rata-rata nilai" height={classData.length * 50 + 40}>
          <HorizontalBarChart
            data={rankingData}
            labelKey="label"
            valueKey="avg"
            color="#1e3a5f"
            valueLabel="Rata-rata"
          />
        </ChartContainer>
        <ChartContainer title="Rata-rata Nilai vs Kehadiran" subtitle="Perbandingan per kelas">
          <BarChart
            data={comparisonData}
            xKey="label"
            yKey="nilai"
            color="#2d5a8e"
            yLabel="Nilai"
          />
        </ChartContainer>
      </div>

      {/* Tabel */}
      <div>
        <h3 className="text-sm font-semibold text-text-primary mb-3">Performa per Kelas</h3>
        <DataTable
          columns={columns}
          data={classData}
          onRowClick={(row) => navigate(`/class/${row.id}`)}
        />
      </div>
    </div>
  );
}
