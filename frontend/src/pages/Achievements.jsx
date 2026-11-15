import { useEffect, useMemo, useState } from 'react';
import {
  Download, ExternalLink, Eye, FileText, GraduationCap,
  Medal, Plus, Search, Trash, Trophy, Upload, UserSearch, Users, X, ChevronRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { students } from '../data/students';
import { classes } from '../data/classes';
import {
  academicAchievements,
  academicCategories,
  achievementLevels,
  nonAcademicAchievements,
  nonAcademicCategories,
} from '../data/achievements';
import { driveFileId } from '../utils/drive';
import { getAchievementCategoryCounts, getAchievementSummary, getClassStudentCounts, getStudentExtracurriculars } from '../utils/calculations';
import { migrateReligiousAchievements } from '../utils/achievementMigration';
import StudentAvatar from '../components/cards/StudentAvatar';

const storageKey = 'simonaka-achievements-v2';
const MAX_FILE_SIZE = 1024 * 1024; // 1 MB: dibatasi karena disimpan di localStorage (prototipe)
const ALLOWED_MIME = ['image/png', 'image/jpeg', 'image/webp', 'application/pdf'];
const demoCertificateUrl = `${import.meta.env.BASE_URL}achievements/sertifikat-demo.svg`;
const todayIso = new Date().toISOString().slice(0, 10);

const medalStyle = {
  gold: { badge: 'bg-gold-100 text-amber-800 border-amber-200', icon: 'from-amber-300 to-amber-500 text-white' },
  silver: { badge: 'bg-slate-100 text-slate-700 border-slate-200', icon: 'from-slate-200 to-slate-400 text-white' },
  bronze: { badge: 'bg-orange-50 text-orange-800 border-orange-200', icon: 'from-orange-300 to-orange-500 text-white' },
  blue: { badge: 'bg-primary-50 text-primary border-primary-100', icon: 'from-primary-lighter to-primary text-white' },
};

/* ----------------------------- helpers ----------------------------- */

function medalTone(rank = '') {
  const r = rank.toLowerCase();
  if (/(juara 1\b|emas)/.test(r)) return 'gold';
  if (/(juara 2\b|perak)/.test(r)) return 'silver';
  if (/(juara 3\b|perunggu)/.test(r)) return 'bronze';
  return 'blue';
}

function formatDate(value) {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? '-'
    : date.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}

/** Hanya terima sertifikat dengan format aman (tidak menerima SVG/HTML unggahan). */
function sanitizeCertificate(cert) {
  if (!cert || typeof cert !== 'object') return null;
  if (cert.type === 'demo') return { type: 'demo', name: 'Sertifikat (contoh demo)' };
  if (cert.type === 'drive' && driveFileId(cert.url)) return { type: 'drive', url: cert.url, name: 'Google Drive' };
  if (
    cert.type === 'upload'
    && ALLOWED_MIME.includes(cert.mime)
    && typeof cert.dataUrl === 'string'
    && cert.dataUrl.startsWith(`data:${cert.mime};base64,`)
  ) {
    return { type: 'upload', mime: cert.mime, dataUrl: cert.dataUrl, name: String(cert.name || 'sertifikat').slice(0, 120) };
  }
  return null;
}

function loadStore() {
  const seed = { academic: academicAchievements, nonAcademic: nonAcademicAchievements };
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey) || 'null');
    if (!stored || !Array.isArray(stored.academic) || !Array.isArray(stored.nonAcademic)) return seed;
    return {
      academic: stored.academic
        .filter((i) => i && typeof i.id === 'string' && typeof i.title === 'string')
        .map((i) => ({ ...i, certificate: sanitizeCertificate(i.certificate) })),
      nonAcademic: migrateReligiousAchievements(stored.nonAcademic
        .filter((i) => i && typeof i.id === 'string' && typeof i.title === 'string'), stored.religious)
        .map((i) => ({ ...i, certificate: sanitizeCertificate(i.certificate) })),
    };
  } catch {
    return seed;
  }
}

/* Modal pratinjau sertifikat */

function CertificateModal({ item, onClose }) {
  const cert = item.certificate;
  const [blobUrl, setBlobUrl] = useState('');
  const fileId = cert?.type === 'drive' ? driveFileId(cert.url) : null;

  useEffect(() => {
    if (cert?.type !== 'upload') return undefined;
    let url = '';
    let cancelled = false;
    fetch(cert.dataUrl)
      .then((res) => res.blob())
      .then((blob) => {
        if (cancelled) return;
        url = URL.createObjectURL(blob);
        setBlobUrl(url);
      })
      .catch(() => setBlobUrl(''));
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [cert]);

  useEffect(() => {
    const onKey = (event) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  let preview = null;
  let viewUrl = '';
  let downloadUrl = '';
  if (cert?.type === 'demo') {
    viewUrl = downloadUrl = demoCertificateUrl;
    preview = <img src={demoCertificateUrl} alt={`Contoh sertifikat ${item.title} (demo, bukan resmi)`} className="w-full rounded-lg" />;
  } else if (cert?.type === 'drive' && fileId) {
    viewUrl = `https://drive.google.com/file/d/${fileId}/view`;
    downloadUrl = `https://drive.google.com/uc?export=download&id=${fileId}`;
    preview = <iframe title={`Sertifikat ${item.title}`} src={`https://drive.google.com/file/d/${fileId}/preview`} className="h-[60vh] w-full rounded-lg border-0" allow="autoplay" />;
  } else if (cert?.type === 'upload') {
    viewUrl = downloadUrl = blobUrl;
    preview = !blobUrl
      ? <p className="py-16 text-center text-sm text-text-secondary">Memuat sertifikat…</p>
      : cert.mime === 'application/pdf'
        ? <iframe title={`Sertifikat ${item.title}`} src={blobUrl} className="h-[60vh] w-full rounded-lg border-0" />
        : <img src={blobUrl} alt={`Sertifikat ${item.title}`} className="mx-auto max-h-[60vh] rounded-lg" />;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="certificate-title"
        onClick={(event) => event.stopPropagation()}
        className="achv-pop w-full max-w-3xl overflow-hidden rounded-2xl bg-card shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-amber-800">Sertifikat</p>
            <h2 id="certificate-title" className="truncate text-base font-semibold">{item.title}</h2>
            <p className="text-xs text-text-secondary">{item.rank} · Tingkat {item.level} · {formatDate(item.date)}</p>
          </div>
          <button id="close-certificate" type="button" onClick={onClose} aria-label="Tutup pratinjau" className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-text-secondary hover:bg-primary-50 hover:text-primary">
            <X size={18} />
          </button>
        </div>
        <div className="max-h-[70vh] overflow-auto bg-bg p-4">{preview}</div>
        {viewUrl && (
          <div className="flex flex-wrap justify-end gap-3 border-t border-border px-5 py-4">
            <a href={viewUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-xs font-semibold text-primary hover:bg-primary-50">
              <ExternalLink size={15} /> Buka di tab baru
            </a>
            <a href={downloadUrl} download={cert?.type === 'upload' ? cert.name : cert?.type === 'demo' ? 'Sertifikat-DEMO.svg' : undefined} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-white hover:bg-primary-light">
              <Download size={15} /> Unduh sertifikat
            </a>
          </div>
        )}
      </div>
    </div>
  );
}

/* Formulir tambah data */

const inputClass = 'mt-1 block w-full rounded-xl border border-border bg-card px-3 py-2.5 text-sm text-text-primary focus:border-primary-light';
const labelClass = 'block text-xs font-semibold text-text-secondary';

/** Form untuk tambah prestasi (akademik / non-akademik). */
function AchievementForm({ type, initialCategory, onSubmit, onCancel }) {
  const isAcademic = type === 'academic';
  const categories = isAcademic ? academicCategories : nonAcademicCategories;
  const [form, setForm] = useState({
    title: '',
    category: categories.find((entry) => entry.id === initialCategory)?.id || categories[0].id,
    level: 'Sekolah',
    rank: '',
    organizer: '',
    date: todayIso,
  });
  const [source, setSource] = useState('upload');
  const isReligious = !isAcademic && form.category === 'keagamaan';
  const [file, setFile] = useState(null);
  const [driveUrl, setDriveUrl] = useState('');
  const [error, setError] = useState('');
  const update = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  function handleFile(event) {
    const selected = event.target.files?.[0];
    setError('');
    setFile(null);
    if (!selected) return;
    if (!ALLOWED_MIME.includes(selected.type)) {
      setError('Format sertifikat harus PNG, JPG, WEBP, atau PDF.');
      event.target.value = '';
      return;
    }
    if (selected.size > MAX_FILE_SIZE) {
      setError('Ukuran file maksimal 1 MB. Untuk file lebih besar, gunakan tautan Google Drive.');
      event.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setFile({ type: 'upload', name: selected.name, mime: selected.type, dataUrl: String(reader.result) });
    reader.onerror = () => setError('File gagal dibaca. Silakan coba lagi.');
    reader.readAsDataURL(selected);
  }

  function handleSubmit(event) {
    event.preventDefault();
    setError('');
    if (!form.title.trim() || !form.rank.trim() || !form.date) {
      setError('Nama kegiatan, capaian/peringkat, dan tanggal wajib diisi.');
      return;
    }
    let certificate = null;
    if (source === 'upload' && file) certificate = sanitizeCertificate(file);
    if (source === 'drive' && driveUrl.trim()) {
      if (!driveFileId(driveUrl.trim())) {
        setError('Masukkan tautan file Google Drive yang valid, bukan tautan folder.');
        return;
      }
      certificate = { type: 'drive', url: driveUrl.trim(), name: 'Google Drive' };
    }
    const ok = onSubmit({
      ...form,
      title: form.title.trim().slice(0, 150),
      rank: form.rank.trim().slice(0, 60),
      organizer: form.organizer.trim().slice(0, 120),
      certificate,
    });
    if (!ok) setError('Data gagal disimpan. Penyimpanan browser mungkin penuh; coba file yang lebih kecil atau gunakan tautan Drive.');
  }

  const borderColor = isAcademic ? 'border-primary-100 bg-primary-50/40' : 'border-amber-200 bg-gold-50/40';

  return (
    <form onSubmit={handleSubmit} className={`achv-pop grid gap-4 rounded-xl border ${borderColor} p-5 sm:grid-cols-2`}>
      <h3 className="text-sm font-semibold sm:col-span-2">
        {isAcademic ? 'Tambah Prestasi Akademik' : 'Tambah Prestasi Non-Akademik'}
      </h3>
      <label className={`${labelClass} sm:col-span-2`}>{isAcademic ? 'Nama kompetisi / kegiatan akademik' : 'Nama lomba / kegiatan'}
        <input id="achv-title" value={form.title} onChange={update('title')} placeholder={isAcademic ? 'cth. Olimpiade Sains Nasional Matematika' : isReligious ? 'cth. Hafalan Juz 30 atau Imam Salat Zuhur' : 'cth. Lomba Futsal Pelajar Antar-SMA'} className={inputClass} required />
      </label>
      <label className={labelClass}>Kategori
        <select id="achv-category" value={form.category} onChange={update('category')} className={inputClass}>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
      </label>
      <label className={labelClass}>Tingkat
        <select id="achv-level" value={form.level} onChange={update('level')} className={inputClass}>
          {achievementLevels.map((l) => <option key={l} value={l}>{l}</option>)}
        </select>
      </label>
      <label className={labelClass}>Capaian / peringkat
        <input id="achv-rank" value={form.rank} onChange={update('rank')} placeholder={isReligious ? 'cth. Hafal 1 juz, menjadi imam 3 kali' : 'cth. Juara 1, Medali Emas'} className={inputClass} required />
      </label>
      <label className={labelClass}>Tanggal
        <input id="achv-date" type="date" max={todayIso} value={form.date} onChange={update('date')} className={inputClass} required />
      </label>
      <label className={`${labelClass} sm:col-span-2`}>Penyelenggara
        <input id="achv-organizer" value={form.organizer} onChange={update('organizer')} placeholder="cth. Dispora Kota Balikpapan" className={inputClass} />
      </label>

      <fieldset className="space-y-3 sm:col-span-2">
        <legend className={labelClass}>Sertifikat (opsional)</legend>
        <div className="inline-flex rounded-xl border border-border bg-card p-1 text-xs font-semibold">
          {[['upload', 'Unggah file'], ['drive', 'Tautan Google Drive']].map(([value, label]) => (
            <button key={value} id={`achv-source-${value}`} type="button" onClick={() => { setSource(value); setError(''); }}
              className={`rounded-lg px-3 py-1.5 transition-colors ${source === value ? 'bg-primary text-white' : 'text-text-secondary hover:text-primary'}`}>
              {label}
            </button>
          ))}
        </div>
        {source === 'upload' ? (
          <label htmlFor="achv-file" className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-primary-100 bg-card px-4 py-6 text-center hover:border-primary-light">
            <Upload size={22} className="text-primary-light" />
            <span className="text-sm font-medium text-text-primary">{file ? file.name : 'Pilih file sertifikat'}</span>
            <span className="text-[11px] text-text-muted">PNG, JPG, WEBP, atau PDF · maks. 1 MB</span>
            <input id="achv-file" type="file" accept=".png,.jpg,.jpeg,.webp,.pdf,image/png,image/jpeg,image/webp,application/pdf" onChange={handleFile} className="sr-only" />
          </label>
        ) : (
          <input id="achv-drive" type="url" value={driveUrl} onChange={(e) => setDriveUrl(e.target.value)} placeholder="https://drive.google.com/file/d/.../view" className={inputClass} />
        )}
      </fieldset>

      {error && <p role="alert" className="text-xs text-danger sm:col-span-2">{error}</p>}
      <div className="flex flex-wrap gap-3 sm:col-span-2">
        <button id="achv-submit" type="submit" className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-white hover:bg-primary-light"><Plus size={15} /> Simpan prestasi</button>
        <button type="button" onClick={onCancel} className="rounded-xl border border-border bg-card px-4 py-2.5 text-xs font-semibold text-text-secondary hover:text-primary">Batal</button>
      </div>
    </form>
  );
}

/* Komponen pendukung halaman */

function CategoryChips({ idPrefix, items, value, onChange, counts }) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter kategori">
      {[{ id: 'all', label: 'Semua' }, ...items].map((c) => (
        <button
          key={c.id}
          id={`${idPrefix}-filter-${c.id}`}
          type="button"
          aria-pressed={value === c.id}
          onClick={() => onChange(c.id)}
          className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition-all
            ${value === c.id ? 'border-primary bg-primary text-white shadow-md shadow-primary/20' : 'border-border bg-card text-text-secondary hover:border-primary-100 hover:text-primary'}`}
        >
          {c.label}
          <span className={`rounded-full px-1.5 text-[10px] ${value === c.id ? 'bg-white/20' : 'bg-bg'}`}>{counts[c.id] || 0}</span>
        </button>
      ))}
    </div>
  );
}

function EmptyState({ icon: Icon, text }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border bg-card px-6 py-12 text-center">
      <div className="rounded-full bg-bg p-4 text-text-muted"><Icon size={26} /></div>
      <p className="text-sm text-text-secondary">{text}</p>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, tone }) {
  return (
    <div aria-label={label} className="flex min-w-0 items-start gap-4 rounded-xl border border-border bg-card p-5 sm:p-6">
      <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${tone}`}>
        <Icon size={21} aria-hidden="true" />
      </div>
      <div className="min-w-0">
        <p className="text-3xl font-semibold leading-10 tabular-nums text-text-primary">{value}</p>
        <p className="mt-1 text-xs font-medium leading-5 text-text-secondary">{label}</p>
      </div>
    </div>
  );
}

/** Reusable achievement card list for both academic and non-academic. */
function AchievementList({ items, categoryList, canManage, onView, onRemove, storeKey }) {
  return (
    <ul className="grid gap-4 xl:grid-cols-2">
      {items.map((item) => {
        const tone = medalStyle[medalTone(item.rank)];
        const category = categoryList.find((c) => c.id === item.category);
        return (
          <li key={item.id} className="flex gap-4 rounded-xl border border-border bg-card p-5">
            <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br shadow-md ${tone.icon}`}>
              <Medal size={22} />
            </div>
            <div className="min-w-0 flex-1 space-y-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${tone.badge}`}>{item.rank}</span>
                  <span className="rounded-full bg-bg px-2.5 py-0.5 text-[11px] font-medium text-text-secondary">Tingkat {item.level}</span>
                </div>
                <h3 className="mt-2 font-semibold leading-snug text-text-primary">{item.title}</h3>
                <p className="mt-1 text-xs text-text-secondary">{category?.label} · {item.organizer || 'Penyelenggara tidak dicantumkan'} · {formatDate(item.date)}</p>
                {item.verifier && <p className="mt-1 text-xs text-text-secondary">Diverifikasi oleh {item.verifier}</p>}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {item.certificate ? (
                  <button id={`view-cert-${item.id}`} type="button" onClick={() => onView(item)} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary-50 px-3 py-2 text-xs font-semibold text-primary hover:bg-primary-100">
                    <Eye size={15} /> Lihat sertifikat
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs text-text-muted"><FileText size={14} /> Sertifikat belum diunggah</span>
                )}
                {item.certificate?.type === 'demo' && <span className="text-[11px] text-text-muted">(contoh demo)</span>}
                {canManage && (
                  <button type="button" onClick={() => onRemove(storeKey, item.id)} aria-label={`Hapus prestasi ${item.title}`} className="ml-auto inline-flex h-11 w-11 items-center justify-center rounded-lg text-text-muted hover:bg-danger-light hover:text-danger">
                    <Trash size={15} />
                  </button>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/* ------------------------------- page ------------------------------- */

export default function Achievements() {
  const { user } = useAuth();
  // Guru melihat semua siswa; kelola data hanya pengelola
  const canManage = user?.role === 'management';
  const canViewAll = canManage || user?.role === 'teacher';
  const visibleStudents = useMemo(
    () => (canViewAll ? students : students.filter((s) => user?.student_ids?.includes(s.id))),
    [canViewAll, user],
  );
  const [selectedId, setSelectedId] = useState('');
  const [store, setStore] = useState(loadStore);
  const [tab, setTab] = useState('academic');
  const [acFilter, setAcFilter] = useState('all');
  const [naFilter, setNaFilter] = useState('all');
  const [viewing, setViewing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [notice, setNotice] = useState('');
  // Pengelola mencari siswa dulu sebelum melihat prestasinya
  const [query, setQuery] = useState('');
  // Guru & pengelola memilih kelas dulu lewat kartu sebelum mencari siswa
  const [selectedClassId, setSelectedClassId] = useState(null);
  const [classFilter, setClassFilter] = useState('all');
  const [page, setPage] = useState(1);
  const PER_PAGE = 12;

  const student = canViewAll
    ? visibleStudents.find((s) => s.id === selectedId)
    : (visibleStudents.find((s) => s.id === selectedId) || visibleStudents[0]);
  const studentClass = classes.find((c) => c.id === student?.class_id);
  const subject = canViewAll ? 'siswa' : 'Anda';
  const extracurriculars = useMemo(() => getStudentExtracurriculars(student?.id), [student?.id]);

  /* Daftar hasil filter */
  const academic = useMemo(
    () => store.academic.filter((i) => i.student_id === student?.id).sort((a, b) => b.date.localeCompare(a.date)),
    [store, student],
  );
  const nonAcademic = useMemo(
    () => store.nonAcademic.filter((i) => i.student_id === student?.id).sort((a, b) => b.date.localeCompare(a.date)),
    [store, student],
  );
  const stats = useMemo(() => getAchievementSummary(academic, nonAcademic), [academic, nonAcademic]);
  const acCounts = useMemo(() => getAchievementCategoryCounts(academic), [academic]);
  const naCounts = useMemo(() => getAchievementCategoryCounts(nonAcademic), [nonAcademic]);
  const acList = acFilter === 'all' ? academic : academic.filter((i) => i.category === acFilter);
  const naList = naFilter === 'all' ? nonAcademic : nonAcademic.filter((i) => i.category === naFilter);

  function persist(next) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setStore(next);
      return true;
    } catch {
      return false;
    }
  }

  function addAcademic(data) {
    if (!canManage || !student) return false;
    const ok = persist({ ...store, academic: [...store.academic, { ...data, id: `aa-${Date.now()}`, student_id: student.id }] });
    if (ok) { setShowForm(false); setAcFilter('all'); setNotice('Prestasi akademik berhasil ditambahkan.'); }
    return ok;
  }

  function addNonAcademic(data) {
    if (!canManage || !student) return false;
    const ok = persist({ ...store, nonAcademic: [...store.nonAcademic, { ...data, id: `na-${Date.now()}`, student_id: student.id }] });
    if (ok) { setShowForm(false); setNaFilter('all'); setNotice('Prestasi non-akademik berhasil ditambahkan.'); }
    return ok;
  }

  function remove(kind, id) {
    if (!canManage || !window.confirm('Hapus catatan ini?')) return;
    if (persist({ ...store, [kind]: store[kind].filter((i) => i.id !== id) })) setNotice('Catatan telah dihapus.');
  }

  function switchTab(next) {
    setTab(next);
    setShowForm(false);
    setNotice('');
  }

  // Hasil pencarian siswa untuk pengelola (nama, NIS, atau kelas)
  const searchResults = useMemo(() => {
    if (!canViewAll) return [];
    const q = query.trim().toLowerCase();
    return visibleStudents.filter((s) => {
      if (classFilter !== 'all' && s.class_id !== classFilter) return false;
      if (!q) return true;
      const cls = classes.find((c) => c.id === s.class_id);
      return (
        s.name.toLowerCase().includes(q) ||
        s.nis.includes(q) ||
        (cls?.name || '').toLowerCase().includes(q)
      );
    });
  }, [canViewAll, visibleStudents, query, classFilter]);

  const totalPages = Math.max(1, Math.ceil(searchResults.length / PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const pagedResults = searchResults.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE);
  const classStudentCount = useMemo(() => getClassStudentCounts(visibleStudents), [visibleStudents]);

  if (!student && !canViewAll) {
    return <div className="rounded-xl border border-border bg-card p-8 text-center text-text-secondary">Belum ada data siswa yang terhubung dengan akun Anda.</div>;
  }

  // Pengelola belum memilih siswa: tampilkan pencarian siswa dulu
  if (!student) {
    return (
      <div className="space-y-6">
        {/* Banner halaman */}
        <section className="border-b border-border pb-6">
          <div className="relative z-10">
            <h1 className="text-2xl font-semibold tracking-tight text-primary">Prestasi siswa</h1>
            <p className="mt-2 max-w-xl text-xs leading-relaxed text-text-secondary">
              Cari siswa untuk melihat prestasi akademik, non-akademik, dan ekstrakurikuler yang diikuti.
            </p>
          </div>
        </section>

        {/* Pilih kelas dulu lewat kartu sebelum mencari siswa */}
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

        {selectedClassId && (
        <>
        {/* Pencarian siswa */}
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
          </div>

          {searchResults.length === 0 ? (
            <EmptyState icon={UserSearch} text={query.trim() || classFilter !== 'all' ? 'Tidak ada siswa yang cocok dengan pencarian.' : 'Belum ada siswa terdaftar.'} />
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
                      onClick={() => { setSelectedId(s.id); setShowForm(false); setNotice(''); }}
                      className="flex min-h-11 w-full items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 text-left hover:border-primary-100 hover:bg-primary-50/50 transition-colors"
                    >
                      <StudentAvatar student={s} size="sm" />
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
        </>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Banner halaman */}
      <section className="border-b border-border pb-6">
        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-primary">Prestasi siswa</h1>
            <p className="mt-2 max-w-xl text-xs leading-relaxed text-text-secondary">
              Lihat prestasi akademik, non-akademik, dan ekstrakurikuler yang diikuti {subject}, termasuk kegiatan keagamaan.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-5 text-primary">
            <div className="flex flex-col items-center gap-1">
              <p className="text-xl font-bold">{stats.totalAchievements}</p>
              <p className="text-xs text-text-secondary">Total prestasi</p>
            </div>
          </div>
        </div>
      </section>

      {/* Info siswa / pemilih siswa */}
      <section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <StudentAvatar student={student} />
          <div>
            <h2 className="font-semibold">{student.name}</h2>
            <p className="text-xs text-text-secondary">NIS: {student.nis} · Kelas {studentClass?.name || 'Tidak terdaftar'}</p>
          </div>
        </div>
        {canViewAll && (
          <button
            type="button"
            onClick={() => { setSelectedId(''); setQuery(''); setClassFilter(selectedClassId || 'all'); setPage(1); setShowForm(false); setNotice(''); }}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border px-4 text-xs font-semibold text-text-secondary hover:bg-primary-50 hover:text-primary transition-colors"
          >
            <UserSearch size={15} /> Cari siswa lain
          </button>
        )}
      </section>

      {/* Statistik */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatCard icon={GraduationCap} label="Prestasi Akademik" value={academic.length} tone="bg-primary-50 text-primary" />
        <StatCard icon={Trophy} label="Prestasi Non-Akademik" value={nonAcademic.length} tone="bg-gold-100 text-amber-800" />
      </div>

      {/* Tab */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div role="tablist" aria-label="Prestasi dan ekstrakurikuler" className="flex max-w-full flex-wrap gap-1 rounded-xl border border-border bg-card p-1">
          {[
            { id: 'academic', label: 'Akademik', icon: GraduationCap },
            { id: 'non-academic', label: 'Non-Akademik', icon: Medal },
            { id: 'extracurricular', label: 'Ekstrakurikuler', icon: Users },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button key={t.id} id={`tab-${t.id}`} role="tab" type="button" aria-selected={active} aria-controls={`panel-${t.id}`} onClick={() => switchTab(t.id)}
                className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all sm:text-sm
                  ${active ? 'bg-primary text-white shadow-md shadow-primary/20' : 'text-text-secondary hover:text-primary'}`}>
                <Icon size={16} /> {t.label}
              </button>
            );
          })}
        </div>
        {canManage && tab !== 'extracurricular' && !showForm && (
          <button id="add-achievement" type="button" onClick={() => { setShowForm(true); setNotice(''); }} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-xs font-semibold text-sidebar shadow-md shadow-accent/25 hover:bg-accent-light">
            <Plus size={16} /> {tab === 'academic' ? 'Tambah prestasi akademik' : 'Tambah prestasi non-akademik'}
          </button>
        )}
      </div>

      {notice && <p role="status" className="rounded-xl border border-green-200 bg-success-light/60 px-4 py-3 text-xs font-medium text-green-800">{notice}</p>}

      {/* Panel akademik */}
      {tab === 'academic' && (
        <section id="panel-academic" role="tabpanel" aria-labelledby="tab-academic" className="space-y-4">
          {canManage && showForm && <AchievementForm type="academic" onSubmit={addAcademic} onCancel={() => setShowForm(false)} />}
          <CategoryChips idPrefix="ac" items={academicCategories} value={acFilter} onChange={setAcFilter} counts={acCounts} />
          {acList.length === 0 ? (
            <EmptyState icon={GraduationCap} text={`Belum ada prestasi akademik ${acFilter === 'all' ? '' : 'pada kategori ini '}yang tercatat untuk ${subject}.`} />
          ) : (
            <AchievementList items={acList} categoryList={academicCategories} canManage={canManage} onView={setViewing} onRemove={remove} storeKey="academic" />
          )}
        </section>
      )}

      {/* Panel non-akademik */}
      {tab === 'non-academic' && (
        <section id="panel-non-academic" role="tabpanel" aria-labelledby="tab-non-academic" className="space-y-4">
          {canManage && showForm && <AchievementForm type="non-academic" initialCategory={naFilter} onSubmit={addNonAcademic} onCancel={() => setShowForm(false)} />}
          <CategoryChips idPrefix="na" items={nonAcademicCategories} value={naFilter} onChange={setNaFilter} counts={naCounts} />
          {naList.length === 0 ? (
            <EmptyState icon={Trophy} text={`Belum ada prestasi non-akademik ${naFilter === 'all' ? '' : 'pada kategori ini '}yang tercatat untuk ${subject}.`} />
          ) : (
            <AchievementList items={naList} categoryList={nonAcademicCategories} canManage={canManage} onView={setViewing} onRemove={remove} storeKey="nonAcademic" />
          )}
        </section>
      )}

      {tab === 'extracurricular' && (
        <section id="panel-extracurricular" role="tabpanel" aria-labelledby="tab-extracurricular" className="space-y-4">
          <div>
            <h2 className="text-base font-semibold text-text-primary">Ekstrakurikuler yang diikuti</h2>
            <p className="mt-1 text-xs leading-relaxed text-text-secondary">Data contoh keikutsertaan siswa, belum terhubung dengan data sekolah.</p>
          </div>
          {extracurriculars.length === 0 ? (
            <EmptyState icon={Users} text={`Belum ada ekstrakurikuler yang tercatat untuk ${subject}.`} />
          ) : (
            <ul className="divide-y divide-border rounded-xl border border-border bg-card">
              {extracurriculars.map((item) => (
                <li key={item.id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <h3 className="break-words text-sm font-semibold text-text-primary">{item.name}</h3>
                    <dl className="mt-2 flex flex-wrap gap-x-6 gap-y-2 text-xs">
                      <div><dt className="text-text-secondary">Tahun ajaran</dt><dd className="mt-1 text-text-primary">{item.academic_year}</dd></div>
                      <div><dt className="text-text-secondary">Peran</dt><dd className="mt-1 text-text-primary">{item.role}</dd></div>
                    </dl>
                  </div>
                  <span className="self-start rounded-lg bg-primary-50 px-3 py-2 text-xs font-medium text-primary sm:self-center">{item.status}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {canManage && tab !== 'extracurricular' && (
        <p className="rounded-xl border border-gold-100 bg-gold-50 p-4 text-xs text-amber-800">
          Mode prototipe: data prestasi dan sertifikat unggahan tersimpan di browser ini (maks. 1 MB per file), belum tersinkron ke perangkat lain.
          Untuk sertifikat berukuran besar, gunakan tautan Google Drive.
        </p>
      )}

      {viewing && <CertificateModal item={viewing} onClose={() => setViewing(null)} />}
    </div>
  );
}
