import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFilters } from '../context/FilterContext';
import { Search, Users } from 'lucide-react';
import { classes } from '../data/classes';
import { getClassStudentCounts, getEnrichedStudents } from '../utils/calculations';
import FilterSelect from '../components/filters/FilterSelect';
import DataTable from '../components/tables/DataTable';
import StatusBadge from '../components/tables/StatusBadge';

export default function StudentMonitoring() {
  const { filters } = useFilters();
  const navigate = useNavigate();
  const semesterId = filters.semester;

  const [search, setSearch] = useState('');
  // Pilih kelas dulu lewat kartu; tabel siswa tetap dipertahankan setelahnya
  const [selectedClassId, setSelectedClassId] = useState(null);
  const [statusFilter, setStatusFilter] = useState(null);

  const enrichedStudents = useMemo(() => getEnrichedStudents(semesterId), [semesterId]);
  const classStudentCount = useMemo(() => getClassStudentCounts(enrichedStudents), [enrichedStudents]);

  const filteredStudents = useMemo(() => {
    let result = enrichedStudents;
    if (search) {
      const q = search.toLowerCase();
      result = result.filter((s) => s.name.toLowerCase().includes(q));
    }
    if (selectedClassId) {
      result = result.filter((s) => s.class_id === selectedClassId);
    }
    if (statusFilter) {
      result = result.filter((s) => s.status === statusFilter);
    }
    return result;
  }, [enrichedStudents, search, selectedClassId, statusFilter]);

  const columns = [
    { key: 'name', label: 'Nama Siswa' },
    { key: 'className', label: 'Kelas' },
    { key: 'avgScore', label: 'Rata-rata', render: (v) => v?.toFixed(1) },
    { key: 'attendancePct', label: 'Kehadiran', render: (v) => `${v}%` },
    { key: 'status', label: 'Status', render: (v) => <StatusBadge status={v} />, sortable: false },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-primary">Monitoring siswa</h1>
        <p className="mt-2 text-xs text-text-secondary">Pilih kelas untuk meninjau nilai, kehadiran, dan status setiap siswa.</p>
      </div>
      {/* Pilih kelas dulu lewat kartu */}
      {!selectedClassId && (
        <section aria-label="Pilih kelas" className="space-y-4 rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2">
            <Users size={16} className="text-primary" />
            <h2 className="text-sm font-semibold">Pilih Kelas</h2>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {classes.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => { setSelectedClassId(c.id); setSearch(''); setStatusFilter(null); }}
                className="flex min-h-11 flex-col items-start rounded-xl border border-border bg-bg p-4 text-left hover:border-primary-light hover:bg-primary-50/50 transition-colors"
              >
                <span className="text-sm font-bold text-text-primary">Kelas {c.name}</span>
                <span className="mt-1 text-xs text-text-secondary">{classStudentCount[c.id] || 0} siswa</span>
                <span className="mt-0.5 text-[11px] text-text-muted">Wali kelas: {c.wali_kelas}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Pencarian & filter dalam kelas terpilih */}
      {selectedClassId && (
      <div className="bg-card rounded-xl border border-border p-4">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold text-text-primary">
            Kelas {classes.find((c) => c.id === selectedClassId)?.name}
          </p>
          <button
            type="button"
            onClick={() => { setSelectedClassId(null); setSearch(''); setStatusFilter(null); }}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-xs font-semibold text-text-secondary hover:bg-primary-50 hover:text-primary transition-colors"
          >
            ← Ganti kelas
          </button>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          {/* Pencarian */}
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
      )}

      {/* Jumlah hasil */}
      {selectedClassId && (
      <div className="flex items-center justify-between">
        <p className="text-sm text-text-secondary">
          Menampilkan <span className="font-semibold text-text-primary">{filteredStudents.length}</span> siswa
        </p>
      </div>
      )}

      {/* Tabel */}
      {selectedClassId && (
      <DataTable
        columns={columns}
        data={filteredStudents}
        onRowClick={(row) => navigate(`/students/${row.id}`)}
        emptyMessage="Tidak ada siswa yang cocok dengan pencarian"
          />
      )}
    </div>
  );
}
