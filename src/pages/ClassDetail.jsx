import { useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useFilters } from '../context/FilterContext';
import { ArrowLeft, Users, Award, CalendarCheck } from 'lucide-react';
import { classes } from '../data/classes';
import { students } from '../data/students';
import { getEnrichedStudents, getAverageScore, getAttendancePercentage } from '../utils/calculations';
import { grades } from '../data/grades';
import { attendance } from '../data/attendance';
import KPICard from '../components/cards/KPICard';
import DataTable from '../components/tables/DataTable';
import StatusBadge from '../components/tables/StatusBadge';

export default function ClassDetail() {
  const { classId } = useParams();
  const { filters } = useFilters();
  const navigate = useNavigate();
  const semesterId = filters.semester;

  const cls = classes.find((c) => c.id === classId);
  const classStudents = useMemo(
    () => getEnrichedStudents(semesterId).filter((s) => s.class_id === classId),
    [semesterId, classId]
  );

  const classGrades = useMemo(
    () => {
      const sIds = students.filter((s) => s.class_id === classId).map((s) => s.id);
      return grades.filter((g) => sIds.includes(g.student_id) && g.semester_id === semesterId);
    },
    [semesterId, classId]
  );
  const classAtt = useMemo(
    () => {
      const sIds = students.filter((s) => s.class_id === classId).map((s) => s.id);
      return attendance.filter((a) => sIds.includes(a.student_id) && a.semester_id === semesterId);
    },
    [semesterId, classId]
  );

  const avg = useMemo(() => getAverageScore(classGrades), [classGrades]);
  const attPct = useMemo(() => getAttendancePercentage(classAtt), [classAtt]);

  const columns = [
    { key: 'name', label: 'Nama Siswa' },
    { key: 'avgScore', label: 'Rata-rata', render: (v) => v?.toFixed(1) },
    { key: 'highestScore', label: 'Tertinggi' },
    { key: 'lowestScore', label: 'Terendah' },
    { key: 'attendancePct', label: 'Kehadiran', render: (v) => `${v}%` },
    { key: 'status', label: 'Status', render: (v) => <StatusBadge status={v} />, sortable: false },
  ];

  if (!cls) {
    return (
      <div className="text-center py-12 text-text-muted">
        <p>Kelas tidak ditemukan</p>
        <Link to="/class" className="text-primary text-sm mt-2 inline-block">Kembali</Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Tombol kembali */}
      <button
        onClick={() => navigate('/class')}
        className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm text-text-secondary hover:text-primary hover:bg-primary-50 transition-colors"
      >
        <ArrowLeft size={16} />
        Kembali ke Performa Kelas
      </button>

      {/* Info kelas */}
      <div className="bg-card rounded-xl border border-border p-6">
        <h2 className="text-xl font-bold text-text-primary">Kelas {cls.name}</h2>
        <p className="text-sm text-text-secondary mt-1">Wali Kelas: {cls.wali_kelas}</p>
      </div>

      {/* Kartu KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KPICard title="Jumlah Siswa" value={classStudents.length} icon={Users} color="primary" />
        <KPICard title="Rata-rata Nilai" value={avg.toFixed(1)} icon={Award} color="accent" />
        <KPICard title="Kehadiran" value={`${attPct}%`} icon={CalendarCheck} color="success" />
      </div>

      {/* Tabel siswa */}
      <div>
        <h3 className="text-sm font-semibold text-text-primary mb-3">Daftar Siswa</h3>
        <DataTable
          columns={columns}
          data={classStudents}
          onRowClick={(row) => navigate(`/students/${row.id}`)}
        />
      </div>
    </div>
  );
}
