import { useMemo, useState } from 'react';
import { Award, ChevronRight, Download, ExternalLink, FileText, FolderOpen, Save, Search, UserSearch, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { alumni, students } from '../data/students';
import { classes } from '../data/classes';
import { driveFileId } from '../utils/drive';
import { getAlumniCountsByYear, getClassStudentCounts } from '../utils/calculations';

const storageKey = 'simonaka-document-links-v1';
const documentTypes = [
  { id: 'diploma', title: 'E-Ijazah', description: 'Dokumen ijazah elektronik siswa.' },
  { id: 'tka', title: 'Hasil TKA', description: 'Hasil Tes Kemampuan Akademik siswa.' },
];

function DocumentCard({ type, studentId, savedUrl, canManage, onSave }) {
  const [url, setUrl] = useState(savedUrl || '');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const fileId = driveFileId(savedUrl);
  const isDemo = studentId === 's-001' && type.id === 'diploma' && savedUrl === undefined;
  const demoUrl = `${import.meta.env.BASE_URL}documents/e-ijazah-demo.svg`;
  const isAvailable = Boolean(fileId) || isDemo;

  function handleSave(event) {
    event.preventDefault();
    setMessage('');
    setError('');
    const value = url.trim();
    if (value && !driveFileId(value)) {
      setError('Masukkan tautan file Google Drive yang valid, bukan tautan folder.');
      return;
    }
    if (!onSave(type.id, value)) {
      setError('Tautan gagal disimpan. Periksa izin penyimpanan browser lalu coba lagi.');
      return;
    }
    setMessage(value ? 'Tautan dokumen berhasil disimpan.' : 'Tautan dokumen telah dihapus.');
  }

  return (
    <article className="rounded-xl border border-border bg-card p-5 sm:p-6 space-y-5">
      <div className="flex items-start gap-3">
        <div className="rounded-xl bg-primary-50 p-3 text-primary"><FileText size={24} /></div>
        <div>
          <h2 className="text-base font-semibold">{type.title}</h2>
          <p className="mt-1 text-xs text-text-secondary">{type.description}</p>
        </div>
      </div>
      <div className="space-y-2">
        <span className={`status-badge ${isAvailable ? 'success' : 'warning'}`}>{isAvailable ? 'Tersedia' : 'Belum tersedia'}</span>
        {isDemo && <p className="text-xs text-text-secondary">Diunggah oleh sekolah · Contoh tampilan (demo)</p>}
      </div>
      {isDemo && (
        <a href={demoUrl} target="_blank" rel="noopener noreferrer" aria-label="Lihat contoh E-Ijazah" className="block overflow-hidden rounded-xl border border-border bg-bg p-3 hover:border-primary-light">
          <img src={demoUrl} alt="Pratinjau E-Ijazah demo Ahmad Rizki Pratama, bukan ijazah resmi" className="w-full rounded-lg" />
        </a>
      )}
      {isAvailable ? (
        <div className="flex flex-wrap gap-3">
          <a href={isDemo ? demoUrl : `https://drive.google.com/uc?export=download&id=${fileId}`} download={isDemo ? 'E-Ijazah-Ahmad-Rizki-Pratama-DEMO.svg' : undefined} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-white hover:bg-primary-light">
            <Download size={16} /> Unduh {type.title}
          </a>
          <a href={isDemo ? demoUrl : `https://drive.google.com/file/d/${fileId}/view`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-xs font-semibold text-primary hover:bg-primary-50">
            <ExternalLink size={16} /> Lihat dokumen
          </a>
        </div>
      ) : (
        <p className="text-sm text-text-secondary">Dokumen belum ditambahkan oleh sekolah.</p>
      )}
      {canManage && (
        <form onSubmit={handleSave} className="space-y-3 border-t border-border-light pt-5">
          <label htmlFor={`${studentId}-${type.id}`} className="block text-xs font-semibold text-text-secondary">Tautan file Google Drive</label>
          <input id={`${studentId}-${type.id}`} type="url" value={url} onChange={(event) => { setUrl(event.target.value); setMessage(''); setError(''); }} placeholder="https://drive.google.com/file/d/.../view" className="w-full rounded-xl border border-border px-3 py-2.5 text-sm" />
          <p className="text-[11px] text-text-secondary">Kosongkan lalu simpan untuk menghapus tautan.</p>
          <button type="submit" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary-50 px-3 py-2 text-xs font-semibold text-primary hover:bg-primary-100"><Save size={15} /> Simpan tautan</button>
          {error && <p role="alert" className="text-xs text-danger">{error}</p>}
          {message && <p role="status" className="text-xs text-green-700">{message}</p>}
        </form>
      )}
    </article>
  );
}

export default function Documents() {
  const { user } = useAuth();
  // Guru melihat semua siswa; simpan tautan hanya pengelola
  const canManage = user?.role === 'management';
  const canViewAll = canManage || user?.role === 'teacher';
  // Mode daftar: 'student' (siswa aktif) atau 'alumni' (lulusan)
  const [mode, setMode] = useState('student');
  const visibleStudents = useMemo(
    () => (canViewAll ? students : students.filter((student) => user?.student_ids?.includes(student.id))),
    [canViewAll, user]
  );
  const visibleAlumni = useMemo(() => (canViewAll ? alumni : []), [canViewAll]);
  const [selectedId, setSelectedId] = useState('');
  // Pengelola & guru memilih siswa lewat pencarian; siswa langsung ke datanya sendiri
  const [selectedClassId, setSelectedClassId] = useState(null);
  // Alumni dipilih per angkatan (tahun lulus), bukan per kelas
  const [selectedGradYear, setSelectedGradYear] = useState(null);
  const [query, setQuery] = useState('');
  const [classFilter, setClassFilter] = useState('all');
  const [sortConfig, setSortConfig] = useState({ key: 'name', direction: 'asc' });
  const [page, setPage] = useState(1);
  const PER_PAGE = 9;
  const [documents, setDocuments] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey) || '{}');
      return stored && typeof stored === 'object' && !Array.isArray(stored) ? stored : {};
    } catch {
      return {};
    }
  });
  const roster = mode === 'alumni' ? visibleAlumni : visibleStudents;
  const person = canViewAll
    ? roster.find((item) => item.id === selectedId)
    : (visibleStudents.find((item) => item.id === selectedId) || visibleStudents[0]);
  const personClass = classes.find((item) => item.id === person?.class_id);

  // Pencarian: nama, NIS, atau kelas; lalu urutkan dan haluskan
  const searchResults = useMemo(() => {
    if (!canViewAll) return [];
    const q = query.trim().toLowerCase();
    const filtered = roster.filter((s) => {
      if (mode === 'student' && classFilter !== 'all' && s.class_id !== classFilter) return false;
      if (mode === 'alumni' && selectedGradYear && s.graduation_year !== selectedGradYear) return false;
      if (!q) return true;
      const cls = classes.find((c) => c.id === s.class_id);
      return (
        s.name.toLowerCase().includes(q) ||
        s.nis.includes(q) ||
        (cls?.name || '').toLowerCase().includes(q)
      );
    });
    return [...filtered].sort((a, b) => {
      const dir = sortConfig.direction === 'asc' ? 1 : -1;
      if (sortConfig.key === 'class') {
        const aName = (classes.find((c) => c.id === a.class_id)?.name || '').toLowerCase();
        const bName = (classes.find((c) => c.id === b.class_id)?.name || '').toLowerCase();
        return aName.localeCompare(bName) * dir || a.name.localeCompare(b.name);
      }
      if (sortConfig.key === 'nis') return (a.nis.localeCompare(b.nis)) * dir;
      return a.name.localeCompare(b.name) * dir;
    });
  }, [canViewAll, roster, query, classFilter, sortConfig, mode, selectedGradYear]);

  const totalPages = Math.max(1, Math.ceil(searchResults.length / PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const pagedResults = searchResults.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE);
  const classStudentCount = useMemo(() => getClassStudentCounts(visibleStudents), [visibleStudents]);
  const alumniCountByYear = useMemo(() => getAlumniCountsByYear(visibleAlumni), [visibleAlumni]);
  const gradYears = useMemo(
    () => [...new Set(visibleAlumni.map((a) => a.graduation_year))].sort((a, b) => b - a),
    [visibleAlumni]
  );

  function saveDocument(type, url) {
    if (!canManage || !person) return false;
    const next = { ...documents, [person.id]: { ...documents[person.id], [type]: url } };
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setDocuments(next);
      return true;
    } catch {
      return false;
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-primary p-6 text-white sm:p-8">
        <FolderOpen size={28} className="mb-3 text-accent" />
        <h1 className="text-2xl font-semibold">Dokumen Akademik</h1>
        <p className="mt-2 text-sm text-blue-100">Akses dan unduh E-Ijazah serta hasil TKA {canViewAll ? 'siswa' : 'anak Anda'}.</p>
      </section>

      {/* Pengelola & guru: pilih kategori dulu (siswa aktif / alumni) */}
      {canViewAll && (
        <div role="tablist" aria-label="Kategori dokumen" className="flex gap-1 rounded-xl border border-border bg-card p-1">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'student'}
            onClick={() => { setMode('student'); setSelectedId(''); setSelectedClassId(null); setSelectedGradYear(null); setQuery(''); setSortConfig({ key: 'name', direction: 'asc' }); setPage(1); }}
            className={`inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
              mode === 'student' ? 'bg-primary text-white shadow-md shadow-primary/20' : 'text-text-secondary hover:text-primary'
            }`}
          >
            <Users size={16} /> Siswa Aktif
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'alumni'}
            onClick={() => { setMode('alumni'); setSelectedId(''); setSelectedClassId(null); setSelectedGradYear(null); setQuery(''); setSortConfig({ key: 'name', direction: 'asc' }); setPage(1); }}
            className={`inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
              mode === 'alumni' ? 'bg-primary text-white shadow-md shadow-primary/20' : 'text-text-secondary hover:text-primary'
            }`}
          >
            <Award size={16} /> Alumni
          </button>
        </div>
      )}

      {/* Pengelola & guru: pilih kelas (siswa aktif) atau angkatan (alumni) lewat kartu */}
      {canViewAll && mode === 'student' && !selectedClassId && (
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
                onClick={() => { setSelectedClassId(c.id); setClassFilter(c.id); setQuery(''); setPage(1); }}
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

      {canViewAll && mode === 'alumni' && !selectedGradYear && (
        <section aria-label="Pilih angkatan alumni" className="space-y-4 rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2">
            <Award size={16} className="text-primary" />
            <h2 className="text-sm font-semibold">Pilih Angkatan Lulusan</h2>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {gradYears.map((year) => (
              <button
                key={year}
                type="button"
                onClick={() => { setSelectedGradYear(year); setQuery(''); setPage(1); }}
                className="flex min-h-11 flex-col items-start rounded-xl border border-border bg-bg p-4 text-left hover:border-primary-light hover:bg-primary-50/50 transition-colors"
              >
                <span className="text-sm font-bold text-text-primary">Angkatan {year}</span>
                <span className="mt-1 text-xs text-text-secondary">{alumniCountByYear[year] || 0} alumni</span>
                <span className="mt-0.5 text-[11px] text-text-muted">Lulus tahun ajaran {year}/{year + 1}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Pengelola & guru: pilih siswa lewat pencarian dulu */}
      {canViewAll && mode === 'student' && selectedClassId && !person && (
        <section aria-label="Cari siswa" className="space-y-4 rounded-xl border border-border bg-card p-5">
          <div className="flex flex-col gap-3 sm:flex-row">
            <label className="flex-1 text-xs font-medium text-text-secondary">
              Cari siswa
              <div className="relative mt-1">
                <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => { setQuery(e.target.value); setPage(1); }}
                  placeholder="Nama, NIS, atau kelas"
                  aria-label="Cari siswa berdasarkan nama, NIS, atau kelas"
                  className="h-11 w-full rounded-lg border border-border bg-bg pl-9 pr-4 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary-light"
                />
              </div>
            </label>
            <div className="flex min-h-11 items-center rounded-lg border border-border bg-bg px-4 text-xs font-semibold text-text-primary">
              Kelas {classes.find((c) => c.id === selectedClassId)?.name || '-'}
            </div>
            <button
              type="button"
              onClick={() => { setSelectedClassId(null); setClassFilter('all'); setQuery(''); setPage(1); }}
              className="inline-flex min-h-11 items-center gap-2 self-end rounded-lg px-3 text-xs font-semibold text-text-secondary hover:bg-primary-50 hover:text-primary transition-colors"
            >
              ← Ganti kelas
            </button>
            <div className="flex items-end" role="group" aria-label="Urutkan siswa">
              <label className="text-xs font-medium text-text-secondary sm:w-48">
                Urutkan
                <select
                  value={`${sortConfig.key}-${sortConfig.direction}`}
                  onChange={(e) => {
                    const [key, direction] = e.target.value.split('-');
                    setSortConfig({ key, direction });
                    setPage(1);
                  }}
                  className="mt-1 block h-11 w-full rounded-lg border border-border bg-bg px-3 text-sm text-text-primary"
                >
                  <option value="name-asc">Nama A-Z</option>
                  <option value="name-desc">Nama Z-A</option>
                  <option value="nis-asc">NIS naik</option>
                  <option value="nis-desc">NIS turun</option>
                  <option value="class-asc">Kelas A-Z</option>
                  <option value="class-desc">Kelas Z-A</option>
                </select>
              </label>
            </div>
          </div>

          {searchResults.length === 0 ? (
            <div className="rounded-xl border border-border bg-bg p-8 text-center text-sm text-text-muted">
              {query.trim() || classFilter !== 'all'
                ? 'Tidak ada siswa yang cocok dengan pencarian.'
                : 'Belum ada siswa terdaftar.'}
            </div>
          ) : (
            <>
              <p className="text-xs text-text-secondary">
                Menampilkan {(safePage - 1) * PER_PAGE + 1}-{Math.min(safePage * PER_PAGE, searchResults.length)} dari {searchResults.length} siswa
              </p>
              <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {pagedResults.map((s) => {
                  const cls = classes.find((c) => c.id === s.class_id);
                  return (
                    <li key={s.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedId(s.id)}
                        className="flex min-h-11 w-full items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 text-left hover:border-primary-100 hover:bg-primary-50/50 transition-colors"
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-accent to-accent-dark text-xs font-bold text-sidebar">{s.name.charAt(0)}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-text-primary">{s.name}</span>
                          <span className="block text-xs text-text-secondary">NIS: {s.nis} · {cls?.name || 'Tidak terdaftar'}</span>
                        </span>
                        <ChevronRight size={16} className="shrink-0 text-text-muted" />
                      </button>
                    </li>
                  );
                })}
              </ul>
              {totalPages > 1 && (
                <nav aria-label="Halaman pencarian siswa" className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={safePage === 1}
                    className="inline-flex min-h-11 items-center rounded-lg px-3 text-xs font-semibold text-primary hover:bg-primary-50 disabled:text-text-muted disabled:cursor-not-allowed"
                  >
                    ← Sebelumnya
                  </button>
                  <div className="flex flex-wrap gap-1">
                    {Array.from({ length: totalPages }, (_, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setPage(i + 1)}
                        aria-label={`Halaman ${i + 1}`}
                        aria-current={safePage === i + 1 ? 'page' : undefined}
                        className={`inline-flex h-11 min-w-11 items-center justify-center rounded-lg px-3 text-xs font-medium transition-colors ${
                          safePage === i + 1
                            ? 'bg-primary text-white'
                            : 'text-text-secondary hover:bg-primary-50'
                        }`}
                      >
                        {i + 1}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={safePage === totalPages}
                    className="inline-flex min-h-11 items-center rounded-lg px-3 text-xs font-semibold text-primary hover:bg-primary-50 disabled:text-text-muted disabled:cursor-not-allowed"
                  >
                    Berikutnya →
                  </button>
                </nav>
              )}
            </>
          )}
        </section>
      )}

      {/* Alumni: cari dalam angkatan terpilih */}
      {canViewAll && mode === 'alumni' && selectedGradYear && !person && (
        <section aria-label="Cari alumni" className="space-y-4 rounded-xl border border-border bg-card p-5">
          <div className="flex flex-col gap-3 sm:flex-row">
            <label className="flex-1 text-xs font-medium text-text-secondary">
              Cari alumni
              <div className="relative mt-1">
                <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => { setQuery(e.target.value); setPage(1); }}
                  placeholder="Nama atau NIS"
                  aria-label="Cari alumni berdasarkan nama atau NIS"
                  className="h-11 w-full rounded-lg border border-border bg-bg pl-9 pr-4 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary-light"
                />
              </div>
            </label>
            <div className="flex min-h-11 items-center rounded-lg border border-gold-100 bg-gold-50 px-4 text-xs font-semibold text-amber-800">
              Angkatan {selectedGradYear}
            </div>
            <button
              type="button"
              onClick={() => { setSelectedGradYear(null); setQuery(''); setPage(1); }}
              className="inline-flex min-h-11 items-center gap-2 self-end rounded-lg px-3 text-xs font-semibold text-text-secondary hover:bg-primary-50 hover:text-primary transition-colors"
            >
              ← Ganti angkatan
            </button>
            <div className="flex items-end" role="group" aria-label="Urutkan alumni">
              <label className="text-xs font-medium text-text-secondary sm:w-48">
                Urutkan
                <select
                  value={`${sortConfig.key}-${sortConfig.direction}`}
                  onChange={(e) => {
                    const [key, direction] = e.target.value.split('-');
                    setSortConfig({ key, direction });
                    setPage(1);
                  }}
                  className="mt-1 block h-11 w-full rounded-lg border border-border bg-bg px-3 text-sm text-text-primary"
                >
                  <option value="name-asc">Nama A-Z</option>
                  <option value="name-desc">Nama Z-A</option>
                  <option value="nis-asc">NIS naik</option>
                  <option value="nis-desc">NIS turun</option>
                </select>
              </label>
            </div>
          </div>

          {searchResults.length === 0 ? (
            <div className="rounded-xl border border-border bg-bg p-8 text-center text-sm text-text-muted">
              Tidak ada alumni yang cocok dengan pencarian.
            </div>
          ) : (
            <>
              <p className="text-xs text-text-secondary">
                Menampilkan {(safePage - 1) * PER_PAGE + 1}-{Math.min(safePage * PER_PAGE, searchResults.length)} dari {searchResults.length} alumni
              </p>
              <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {pagedResults.map((s) => {
                  const cls = classes.find((c) => c.id === s.class_id);
                  return (
                    <li key={s.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedId(s.id)}
                        className="flex min-h-11 w-full items-center gap-3 rounded-xl border border-gold-100 bg-card px-4 py-3 text-left hover:border-accent hover:bg-gold-50/50 transition-colors"
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-accent to-accent-dark text-xs font-bold text-sidebar">{s.name.charAt(0)}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-text-primary">{s.name}</span>
                          <span className="block text-xs text-text-secondary">NIS: {s.nis} · {cls?.name || 'Tidak terdaftar'}</span>
                        </span>
                        <ChevronRight size={16} className="shrink-0 text-text-muted" />
                      </button>
                    </li>
                  );
                })}
              </ul>
              {totalPages > 1 && (
                <nav aria-label="Halaman pencarian alumni" className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={safePage === 1}
                    className="inline-flex min-h-11 items-center rounded-lg px-3 text-xs font-semibold text-primary hover:bg-primary-50 disabled:text-text-muted disabled:cursor-not-allowed"
                  >
                    ← Sebelumnya
                  </button>
                  <div className="flex flex-wrap gap-1">
                    {Array.from({ length: totalPages }, (_, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setPage(i + 1)}
                        aria-label={`Halaman ${i + 1}`}
                        aria-current={safePage === i + 1 ? 'page' : undefined}
                        className={`inline-flex h-11 min-w-11 items-center justify-center rounded-lg px-3 text-xs font-medium transition-colors ${
                          safePage === i + 1 ? 'bg-primary text-white' : 'text-text-secondary hover:bg-primary-50'
                        }`}
                      >
                        {i + 1}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={safePage === totalPages}
                    className="inline-flex min-h-11 items-center rounded-lg px-3 text-xs font-semibold text-primary hover:bg-primary-50 disabled:text-text-muted disabled:cursor-not-allowed"
                  >
                    Berikutnya →
                  </button>
                </nav>
              )}
            </>
          )}
        </section>
      )}

      {person ? (
        <>
          <section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-semibold">{person.name}</h2>
              <p className="mt-1 text-xs text-text-secondary">
                NIS: {person.nis} ·{' '}
                {mode === 'alumni'
                  ? <>Kelas {personClass?.name || 'Tidak terdaftar'} · <span className="font-semibold text-amber-800">Alumni {person.graduation_year}</span></>
                  : <>Kelas {personClass?.name || 'Tidak terdaftar'}</>}
              </p>
            </div>
            {canViewAll && (
              <button
                type="button"
                onClick={() => { setSelectedId(''); setQuery(''); setClassFilter(selectedClassId || 'all'); setPage(1); }}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-xs font-semibold text-primary hover:bg-primary-50 transition-colors"
              >
                <UserSearch size={15} /> Cari {mode === 'alumni' ? 'alumni lain' : 'siswa lain'}
              </button>
            )}
          </section>
          <div className="grid gap-5 xl:grid-cols-2">
            {documentTypes.map((type) => <DocumentCard key={`${person.id}-${type.id}`} type={type} studentId={person.id} savedUrl={typeof documents[person.id]?.[type.id] === 'string' ? documents[person.id][type.id] : undefined} canManage={canManage} onSave={saveDocument} />)}
          </div>
          <p className="text-xs text-text-secondary">Dokumen sekolah menggunakan Google Drive dan mengikuti izin akses file. E-Ijazah berlabel demo adalah file contoh untuk mencoba pratinjau dan unduhan.</p>
          {canManage && <p className="rounded-xl border border-gold-100 bg-gold-50 p-4 text-xs text-amber-800">Mode prototipe: tautan tersimpan di browser ini, belum tersinkron ke perangkat lain. Pastikan akun Google penerima diberi akses ke file.</p>}
        </>
      ) : !canViewAll && <div className="rounded-xl border border-border bg-card p-8 text-center text-text-secondary">Belum ada data siswa yang terhubung dengan akun Anda.</div>}
    </div>
  );
}
