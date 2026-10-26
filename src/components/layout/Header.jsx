import { useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useFilters } from '../../context/FilterContext';
import { academicYears, semesters } from '../../data/academicYears';
import { ChevronRight, Calendar, LogOut } from 'lucide-react';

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
