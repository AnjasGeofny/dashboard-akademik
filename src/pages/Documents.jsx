import { useState } from 'react';
import { Download, ExternalLink, FileText, FolderOpen, Save } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { students } from '../data/students';
import { classes } from '../data/classes';
import { driveFileId } from '../utils/drive';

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
  const visibleStudents = canViewAll ? students : students.filter((student) => user?.student_ids?.includes(student.id));
  const [selectedId, setSelectedId] = useState('');
  const [documents, setDocuments] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey) || '{}');
      return stored && typeof stored === 'object' && !Array.isArray(stored) ? stored : {};
    } catch {
      return {};
    }
  });
  const student = visibleStudents.find((item) => item.id === selectedId) || visibleStudents[0];
  const studentClass = classes.find((item) => item.id === student?.class_id);

  function saveDocument(type, url) {
    if (!canManage || !student) return false;
    const next = { ...documents, [student.id]: { ...documents[student.id], [type]: url } };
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
      {student ? (
        <>
          <section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-semibold">{student.name}</h2>
              <p className="mt-1 text-xs text-text-secondary">NIS: {student.nis} · Kelas {studentClass?.name || 'Tidak terdaftar'}</p>
            </div>
            {visibleStudents.length > 1 && (
              <label className="text-xs font-medium text-text-secondary sm:max-w-xs">
                Pilih siswa
                <select value={student.id} onChange={(event) => setSelectedId(event.target.value)} className="mt-1 block w-full rounded-lg border border-border bg-bg px-3 py-2.5 text-sm text-text-primary">
                  {visibleStudents.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.nis}</option>)}
                </select>
              </label>
            )}
          </section>
          <div className="grid gap-5 xl:grid-cols-2">
            {documentTypes.map((type) => <DocumentCard key={`${student.id}-${type.id}`} type={type} studentId={student.id} savedUrl={typeof documents[student.id]?.[type.id] === 'string' ? documents[student.id][type.id] : undefined} canManage={canManage} onSave={saveDocument} />)}
          </div>
          <p className="text-xs text-text-secondary">Dokumen sekolah menggunakan Google Drive dan mengikuti izin akses file. E-Ijazah berlabel demo adalah file contoh untuk mencoba pratinjau dan unduhan.</p>
          {canManage && <p className="rounded-xl border border-gold-100 bg-gold-50 p-4 text-xs text-amber-800">Mode prototipe: tautan tersimpan di browser ini, belum tersinkron ke perangkat lain. Pastikan akun Google penerima diberi akses ke file.</p>}
        </>
      ) : <div className="rounded-xl border border-border bg-card p-8 text-center text-text-secondary">Belum ada data siswa yang terhubung dengan akun Anda.</div>}
    </div>
  );
}
