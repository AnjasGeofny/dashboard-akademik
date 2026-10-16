import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFilters } from '../context/FilterContext';
import { Search } from 'lucide-react';
import { classes, gradeLevels } from '../data/classes';
import { getEnrichedStudents } from '../utils/calculations';
import FilterSelect from '../components/filters/FilterSelect';
import DataTable from '../components/tables/DataTable';
import StatusBadge from '../components/tables/StatusBadge';

export default function StudentMonitoring() {
  const { filters } = useFilters();
  const navigate = useNavigate();
  const semesterId = filters.semester;

  const [search, setSearch] = useState('');
  const [gradeFilter, setGradeFilter] = useState(null);
  const [classFilter, setClassFilter] = useState(null);
  const [statusFilter, setStatusFilter] = useState(null);

  const enrichedStudents = useMemo(() => getEnrichedStudents(semesterId), [semesterId]);

  const filteredStudents = useMemo(() => {
    let result = enrichedStudents;
    if (search) {
      const q = search.toLowerCase();
      result = result.filter((s) => s.name.toLowerCase().includes(q));
    }
    if (gradeFilter) {
      result = result.filter((s) => s.gradeLevel === Number(gradeFilter));
    }
    if (classFilter) {
      result = result.filter((s) => s.class_id === classFilter);
    }
    if (statusFilter) {
      result = result.filter((s) => s.status === statusFilter);
    }
    return result;
  }, [enrichedStudents, search, gradeFilter, classFilter, statusFilter]);

  const filteredClasses = gradeFilter
    ? classes.filter((c) => c.grade_level === Number(gradeFilter))
    : classes;

  const columns = [
    { key: 'name', label: 'Nama Siswa' },
    { key: 'className', label: 'Kelas' },
    { key: 'avgScore', label: 'Rata-rata', render: (v) => v?.toFixed(1) },
    { key: 'attendancePct', label: 'Kehadiran', render: (v) => `${v}%` },
    { key: 'status', label: 'Status', render: (v) => <StatusBadge status={v} />, sortable: false },
  ];

  return (
    <div className="space-y-6 page-active">
      {/* Search & Filters */}
      <div className="bg-card rounded-xl border border-border p-4">
        <div className="flex flex-wrap items-end gap-3">
          {/* Search */}
          <div className="flex flex-col gap-1 flex-1 min-w-[200px]">
            <label className="text-[11px] font-medium text-text-secondary uppercase tracking-wide">
              Cari Siswa
            </label>
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search nama siswa..."
                className="w-full pl-9 pr-4 py-2 bg-card border border-border rounded-lg text-sm
                           focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary-light
                           transition-colors"
              />
            </div>
          </div>

          <FilterSelect
            label="Tingkat"
            value={gradeFilter}
            options={gradeLevels.map((g) => ({ value: g.value, label: g.label }))}
            onChange={(v) => { setGradeFilter(v ? Number(v) : null); setClassFilter(null); }}
            allLabel="Semua Tingkat"
          />
          <FilterSelect
            label="Kelas"
            value={classFilter}
            options={filteredClasses.map((c) => ({ value: c.id, label: c.name }))}
            onChange={(v) => setClassFilter(v)}
            allLabel="Semua Kelas"
          />
          <FilterSelect
            label="Status"
            value={statusFilter}
            options={[
              { value: 'Baik', label: 'Baik' },
              { value: 'Perlu Dipantau', label: 'Perlu Dipantau' },
              { value: 'Perlu Perhatian', label: 'Perlu Perhatian' },
            ]}
            onChange={(v) => setStatusFilter(v)}
            allLabel="Semua Status"
          />
        </div>
      </div>

      {/* Results count */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-text-secondary">
          Menampilkan <span className="font-semibold text-text-primary">{filteredStudents.length}</span> siswa
        </p>
      </div>

      {/* Table */}
      <DataTable
        columns={columns}
        data={filteredStudents}
        onRowClick={(row) => navigate(`/students/${row.id}`)}
        emptyMessage="Tidak ada siswa yang cocok dengan pencarian"
      />
    </div>
  );
}
