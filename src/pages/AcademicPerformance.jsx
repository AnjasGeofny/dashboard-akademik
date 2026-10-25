import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFilters } from '../context/FilterContext';
import { Award, TrendingUp, TrendingDown, Target } from 'lucide-react';
import { students } from '../data/students';
import { subjects } from '../data/subjects';
import { grades } from '../data/grades';
import { classes } from '../data/classes';
import {
  getAverageScore,
  getAverageBySubject,
  getScoreDistribution,
  getScoreTrend,
  getEnrichedStudents,
  getStandardAchievement,
} from '../utils/calculations';
import KPICard from '../components/cards/KPICard';
import FilterBar from '../components/filters/FilterBar';
import ChartContainer from '../components/charts/ChartContainer';
import BarChart from '../components/charts/BarChart';
import LineChart from '../components/charts/LineChart';
import DataTable from '../components/tables/DataTable';
import StatusBadge from '../components/tables/StatusBadge';

export default function AcademicPerformance() {
  const { filters } = useFilters();
  const navigate = useNavigate();
  const { semester: semesterId, classId, gradeLevel, subjectId } = filters;

  // Filter nilai sesuai filter aktif
  const filteredGrades = useMemo(() => {
    let fg = grades.filter((g) => g.semester_id === semesterId);
    if (subjectId) fg = fg.filter((g) => g.subject_id === subjectId);
    if (classId) {
      const sIds = students.filter((s) => s.class_id === classId).map((s) => s.id);
      fg = fg.filter((g) => sIds.includes(g.student_id));
    } else if (gradeLevel) {
      const cIds = classes.filter((c) => c.grade_level === Number(gradeLevel)).map((c) => c.id);
      const sIds = students.filter((s) => cIds.includes(s.class_id)).map((s) => s.id);
      fg = fg.filter((g) => sIds.includes(g.student_id));
    }
    return fg;
  }, [semesterId, classId, gradeLevel, subjectId]);

  // KPI
  const avgScore = useMemo(() => getAverageScore(filteredGrades), [filteredGrades]);
  const scores = useMemo(() => filteredGrades.map((g) => g.score), [filteredGrades]);
  const highestScore = scores.length > 0 ? Math.max(...scores) : 0;
  const lowestScore = scores.length > 0 ? Math.min(...scores) : 0;
  const standardPct = useMemo(
    () => getStandardAchievement(semesterId, classId, gradeLevel ? Number(gradeLevel) : null),
    [semesterId, classId, gradeLevel]
  );

  // Chart: analisis mapel dengan nilai rentan vs cukup tinggi (catatan.md)
  const subjectAvgs = useMemo(
    () => getAverageBySubject(semesterId, classId, gradeLevel ? Number(gradeLevel) : null, subjects),
    [semesterId, classId, gradeLevel]
  );
  const trendData = useMemo(
    () => getScoreTrend(null, classId, gradeLevel ? Number(gradeLevel) : null),
    [classId, gradeLevel]
  );
  const distribution = useMemo(
    () => getScoreDistribution(semesterId, classId, gradeLevel ? Number(gradeLevel) : null, subjectId),
    [semesterId, classId, gradeLevel, subjectId]
  );
  const distColors = ['#059669', '#0055a4', '#d97706', '#dc2626'];

  // Table
  const enrichedStudents = useMemo(() => {
    let es = getEnrichedStudents(semesterId);
    if (classId) es = es.filter((s) => s.class_id === classId);
    else if (gradeLevel) es = es.filter((s) => s.gradeLevel === Number(gradeLevel));
    return es;
  }, [semesterId, classId, gradeLevel]);

  const columns = [
    { key: 'name', label: 'Nama Siswa' },
    { key: 'className', label: 'Kelas' },
    { key: 'avgScore', label: 'Rata-rata', render: (v) => v?.toFixed(1) },
    { key: 'highestScore', label: 'Tertinggi' },
    { key: 'lowestScore', label: 'Terendah' },
    { key: 'status', label: 'Status', render: (v) => <StatusBadge status={v} />, sortable: false },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-primary">Performa akademik</h1>
        <p className="mt-2 text-xs text-text-secondary">Bandingkan nilai mata pelajaran dan capaian siswa pada periode terpilih.</p>
      </div>
      <FilterBar showSubject showClass showGradeLevel />

      {/* Kartu KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <KPICard title="Rata-rata Nilai" value={avgScore.toFixed(1)} icon={Award} color="primary" />
        <KPICard title="Nilai Tertinggi" value={highestScore} icon={TrendingUp} color="success" />
        <KPICard title="Nilai Terendah" value={lowestScore} icon={TrendingDown} color="danger" />
        <KPICard title="Mencapai Standar" value={`${standardPct}%`} icon={Target} color="accent" subtitle="≥ 75 rata-rata" />
      </div>

      {/* Chart: analisis mapel rentan vs tinggi */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ChartContainer title="Rata-rata Nilai per Mata Pelajaran" subtitle="Analisis mapel dengan nilai rentan vs tinggi" height={320}>
          <BarChart
            data={subjectAvgs}
            xKey="subject"
            yKey="avg"
            color={(d) => d.avg >= 75 ? '#003572' : '#dc2626'}
            yLabel="Rata-rata"
          />
        </ChartContainer>
        <ChartContainer title="Tren Nilai Akademik" subtitle="Perkembangan per semester">
          <LineChart data={trendData} xKey="semester" yKey="avg" yLabel="Rata-rata Nilai" color="#003572" />
        </ChartContainer>
      </div>

      <ChartContainer title="Distribusi Nilai Siswa" subtitle="Berdasarkan rata-rata nilai siswa" height={280}>
        <BarChart
          data={distribution}
          xKey="label"
          yKey="count"
          color={(d, i) => distColors[i]}
          yLabel="Jumlah Siswa"
        />
      </ChartContainer>

      {/* Tabel: data siswa termasuk nilai tertinggi (catatan.md) */}
      <div>
        <h3 className="text-sm font-bold text-text-primary mb-4">Performa Akademik Siswa</h3>
        <DataTable
          columns={columns}
          data={enrichedStudents}
          onRowClick={(row) => navigate(`/students/${row.id}`)}
        />
      </div>
    </div>
  );
}
