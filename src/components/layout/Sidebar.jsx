import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard,
  GraduationCap,
  CalendarCheck,
  Users,
  UserSearch,
  User,
  FolderOpen,
  Trophy,
  Database,
  LogOut,
  ChevronLeft,
  Menu,
} from 'lucide-react';

const roleLabels = {
  management: 'Pengelola',
  teacher: 'Guru / Tenaga Kependidikan',
  student: 'Siswa / Orang Tua',
};

const menuByRole = {
  management: [
    { path: '/', label: 'Overview', icon: LayoutDashboard },
    { path: '/academic', label: 'Performa Akademik', icon: GraduationCap },
    { path: '/attendance', label: 'Kehadiran', icon: CalendarCheck },
    { path: '/class', label: 'Performa Kelas', icon: Users },
    { path: '/students', label: 'Monitoring Siswa', icon: UserSearch },
    { path: '/achievements', label: 'Prestasi Siswa', icon: Trophy },
    { path: '/documents', label: 'Dokumen', icon: FolderOpen },
    { path: '/data-management', label: 'Import Data', icon: Database },
  ],
  teacher: [
    { path: '/', label: 'Overview', icon: LayoutDashboard },
    { path: '/academic', label: 'Performa Akademik', icon: GraduationCap },
    { path: '/attendance', label: 'Kehadiran', icon: CalendarCheck },
    { path: '/class', label: 'Performa Kelas', icon: Users },
    { path: '/students', label: 'Monitoring Siswa', icon: UserSearch },
    { path: '/achievements', label: 'Prestasi Siswa', icon: Trophy },
    { path: '/documents', label: 'Dokumen', icon: FolderOpen },
  ],
  student: [
    { path: '/my-dashboard', label: 'Dashboard Saya', icon: User },
    { path: '/achievements', label: 'Prestasi', icon: Trophy },
    { path: '/documents', label: 'Dokumen', icon: FolderOpen },
  ],
};

export default function Sidebar({ collapsed, setCollapsed }) {
  const { user, logout } = useAuth();
  const location = useLocation();

  const menu = menuByRole[user?.role] || menuByRole.management;
  const isCollapsed = collapsed;

  return (
    <aside
      className={`sidebar-desktop fixed left-0 top-0 h-dvh bg-sidebar flex flex-col z-40
                  ${isCollapsed ? 'w-[72px]' : 'w-[260px]'}`}
    >
      {/* Kop sidebar dengan aksen emas */}
      <div className={`flex items-center px-5 h-[72px] border-b border-white/10 ${isCollapsed ? 'justify-center' : 'justify-between'}`}>
        {!isCollapsed && (
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center shadow-lg shadow-accent/20">
              <GraduationCap size={20} className="text-sidebar" />
            </div>
            <div>
              <h1 className="text-[15px] font-bold text-white leading-tight tracking-wide">SIMONAKA</h1>
              <p className="text-[10px] text-white/60 font-medium">SMA Patra Dharma</p>
            </div>
          </div>
        )}
        {isCollapsed && (
          <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center shadow-lg shadow-accent/20">
            <GraduationCap size={20} className="text-sidebar" />
          </div>
        )}
      </div>

      {/* Tombol ciutkan / perluas (hanya desktop; navigasi mobile memakai MobileNav) */}
      <div className={`px-3 pt-3 hidden md:flex ${isCollapsed ? 'justify-center' : 'justify-end'}`}>
        <button
          aria-label={isCollapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
          aria-expanded={!isCollapsed}
          onClick={() => setCollapsed(!collapsed)}
          className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-all duration-200"
        >
          {isCollapsed ? <Menu size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>

      {/* Navigasi */}
      <nav className="flex-1 py-3 px-3 overflow-y-auto">
        {!isCollapsed && (
          <p className="text-[10px] font-semibold text-white/60 uppercase tracking-widest px-3 mb-3">Menu Utama</p>
        )}
        <ul className="space-y-1">
          {menu.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path ||
              (item.path !== '/' && location.pathname.startsWith(item.path));

            return (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium
                             transition-all duration-200 group relative
                             ${isActive
                               ? 'bg-accent text-sidebar shadow-md shadow-accent/25'
                               : 'text-white/60 hover:text-white hover:bg-white/10'
                             }
                             ${isCollapsed ? 'justify-center px-2.5' : ''}`}
                  title={isCollapsed ? item.label : undefined}
                >
                  <Icon size={18} className={`shrink-0 ${isActive ? 'text-sidebar' : ''}`} />
                  {!isCollapsed && <span>{item.label}</span>}
                  {isActive && !isCollapsed && (
                    <div className="absolute right-0 top-1/2 -translate-y-1/2 w-[3px] h-5 bg-white rounded-l-full" />
                  )}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Profil pengguna */}
      <div className={`border-t border-white/10 p-4 ${isCollapsed ? 'px-3' : ''}`}>
        <div className={`flex items-center gap-3 ${isCollapsed ? 'justify-center' : ''}`}>
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-accent to-accent-dark flex items-center justify-center shrink-0">
            <span className="text-sidebar text-xs font-bold">
              {user?.name?.charAt(0) || 'U'}
            </span>
          </div>
          {!isCollapsed && (
            <>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-white truncate">{user?.name}</p>
                <p className="text-[10px] text-white/60 truncate font-medium">
                  {roleLabels[user?.role] || 'Pengguna'}
                </p>
              </div>
              <button
                onClick={logout}
                aria-label="Logout"
                title="Logout"
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-white/60 hover:text-white hover:bg-red-500/20 transition-all duration-200"
              >
                <LogOut size={15} />
              </button>
            </>
          )}
        </div>
      </div>
    </aside>
  );
}
