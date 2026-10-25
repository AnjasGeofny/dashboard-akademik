import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useFilters } from '../../context/FilterContext';
import { academicYears, semesters } from '../../data/academicYears';
import { getMonitoringSummary } from '../../utils/calculations';
import { Bell, ChevronRight, Calendar, LogOut } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';

const pageTitles = {
  '/': 'Ringkasan',
  '/academic': 'Performa Akademik',
  '/attendance': 'Kehadiran',
  '/class': 'Performa Kelas',
  '/students': 'Monitoring Siswa',
  '/my-dashboard': 'Dashboard Saya',
  '/data-management': 'Impor Data',
  '/documents': 'Dokumen',
  '/achievements': 'Prestasi Siswa',
};

const roleLabels = {
  management: 'Pengelola',
  teacher: 'Guru / Tenaga Kependidikan',
  student: 'Siswa / Orang Tua',
};

export default function Header() {
  const location = useLocation();
  const { user, logout } = useAuth();
  const { filters } = useFilters();
  const [showNotif, setShowNotif] = useState(false);
  const notifRef = useRef(null);

  // Ringkasan pemantauan hanya relevan untuk pengelola
  const monitoring = user?.role === 'management' ? getMonitoringSummary(filters.semester) : { perhatian: 0, dipantau: 0, total: 0 };

  // Tutup dropdown notifikasi dengan Escape atau klik di luar panel
  useEffect(() => {
    if (!showNotif) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setShowNotif(false);
    };
    const onPointerDown = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setShowNotif(false);
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [showNotif]);

  const pathParts = location.pathname.split('/').filter(Boolean);
  const pageTitle = pageTitles[location.pathname] || pageTitles['/' + pathParts[0]] || 'Dashboard';

  const currentAY = academicYears.find((a) => a.id === filters.academicYear);
  const currentSem = semesters.find((s) => s.id === filters.semester);

  return (
    <header className="sticky top-0 z-30 bg-card border-b border-border">
      <div className="flex items-center justify-between gap-3 px-4 md:px-7 h-[68px]">
        {/* Kiri: judul & breadcrumb */}
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs font-medium">
            <span className="hidden sm:inline text-text-muted">Akademik</span>
            <ChevronRight size={13} className="hidden sm:block shrink-0 text-text-muted" />
            <span className="truncate text-primary">{pageTitle}</span>
          </div>
          <p className="mt-1 text-[10px] text-text-muted md:hidden">SMA Patra Dharma</p>
        </div>

        {/* Kanan: kontrol */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          {/* Info tahun ajaran / semester */}
          <div className="hidden xl:flex items-center gap-2 text-xs">
            <span className="flex items-center gap-1.5 text-text-secondary">
              <Calendar size={12} />
              {currentAY?.name || '-'}
            </span>
            <span className="border-l border-border pl-2 text-text-secondary">
              {currentSem?.name || '-'}
            </span>
          </div>

          {/* Notifikasi: diturunkan dari data monitoring semester aktif (khusus pengelola) */}
          {user?.role === 'management' && (
          <div className="relative" ref={notifRef}>
            <button
              aria-label="Tampilkan notifikasi"
              aria-expanded={showNotif}
              onClick={() => setShowNotif(!showNotif)}
              className="relative inline-flex h-11 w-11 items-center justify-center rounded-xl text-text-secondary hover:text-primary
                         hover:bg-primary-50 transition-all duration-200"
            >
              <Bell size={18} />
              {monitoring.total > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">
                  {monitoring.total}
                </span>
              )}
            </button>
            {showNotif && (
              <div className="fixed right-4 left-4 top-[68px] sm:absolute sm:left-auto sm:right-0 sm:top-12 sm:w-80 bg-card rounded-lg border border-border shadow-lg p-5 z-50">
                <h4 className="text-sm font-bold mb-4 text-text-primary">Notifikasi</h4>
                <div className="space-y-3">
                  {monitoring.total === 0 ? (
                    <p className="text-xs text-text-secondary">Tidak ada siswa yang perlu dipantau pada semester ini.</p>
                  ) : (
                    <>
                      {monitoring.perhatian > 0 && (
                        <Link
                          to="/students"
                          onClick={() => setShowNotif(false)}
                          className="block p-3 rounded-xl bg-danger-light/60 text-xs border border-red-200/50 hover:border-danger/40 transition-colors"
                        >
                          <p className="font-semibold text-red-800">{monitoring.perhatian} siswa perlu perhatian</p>
                          <p className="text-red-600 mt-0.5">Nilai atau kehadiran di bawah ambang batas. Lihat monitoring siswa.</p>
                        </Link>
                      )}
                      {monitoring.dipantau > 0 && (
                        <Link
                          to="/students"
                          onClick={() => setShowNotif(false)}
                          className="block p-3 rounded-xl bg-warning-light/60 text-xs border border-amber-200/50 hover:border-warning/40 transition-colors"
                        >
                          <p className="font-semibold text-amber-800">{monitoring.dipantau} siswa perlu dipantau</p>
                          <p className="text-amber-700 mt-0.5">Cenderung menurun, pantau perkembangannya.</p>
                        </Link>
                      )}
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
          )}

          {/* Profil */}
          <div className="hidden lg:flex items-center gap-3 pl-3 border-l border-border">
            <div className="text-right">
              <p className="text-xs font-semibold text-text-primary leading-tight">{user?.name?.split(',')[0]}</p>
              <p className="text-[10px] text-text-muted font-medium">
                {roleLabels[user?.role] || 'Pengguna'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={logout}
            aria-label="Keluar dari akun"
            title="Keluar"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-3 py-2 text-xs font-medium text-text-secondary transition-colors hover:bg-bg hover:text-primary"
          >
            <LogOut size={16} aria-hidden="true" />
            <span className="hidden sm:inline">Keluar</span>
          </button>
        </div>
      </div>
    </header>
  );
}
