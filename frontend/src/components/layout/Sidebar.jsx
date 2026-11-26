import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard,
  UserSearch,
  User,
  FolderOpen,
  Trophy,
  Database,
  Settings,
  ChevronLeft,
  Menu,
} from 'lucide-react';

const menuByRole = {
  management: [
    { path: '/', label: 'Ringkasan', icon: LayoutDashboard },
    { path: '/students', label: 'Monitoring Siswa', icon: UserSearch },
    { path: '/achievements', label: 'Prestasi Siswa', icon: Trophy },
    { path: '/documents', label: 'Dokumen', icon: FolderOpen },
    { path: '/data-management', label: 'Impor Data', icon: Database },
    { path: '/administration', label: 'Administrasi', icon: Settings },
  ],
  teacher: [
    { path: '/', label: 'Ringkasan', icon: LayoutDashboard },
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
  const { user } = useAuth();
  const location = useLocation();

  const menu = menuByRole[user?.role] || menuByRole.management;
  const isCollapsed = collapsed;

  return (
    <aside
      className={`sidebar-desktop fixed left-0 top-0 h-dvh bg-sidebar flex flex-col z-40
                  transition-[width] duration-200 ${isCollapsed ? 'w-[72px]' : 'w-[232px]'}`}
    >
      {/* Kop sidebar dengan aksen emas */}
      <div className={`flex shrink-0 items-center px-4 h-[88px] border-b border-white/15 ${isCollapsed ? 'justify-center' : 'justify-between'}`}>
        {!isCollapsed && (
          <div className="flex items-center gap-3 overflow-hidden">
            <img
              src={`${import.meta.env.BASE_URL}smaradha-logo.png`}
              alt="Logo SMA Patra Dharma Balikpapan"
              className="h-12 w-12 shrink-0 rounded-full bg-white object-cover object-left"
            />
            <div>
              <p className="text-[15px] font-semibold leading-tight text-accent">SMARADHA</p>
              <p className="mt-1 text-[10px] text-white/75">SMA Patra Dharma</p>
            </div>
          </div>
        )}
        {isCollapsed && (
          <img
            src={`${import.meta.env.BASE_URL}smaradha-logo.png`}
            alt="Logo SMA Patra Dharma Balikpapan"
            className="h-10 w-10 rounded-full bg-white object-cover object-left"
          />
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
      <nav aria-label="Navigasi utama" className="flex-1 py-3 px-3 overflow-y-auto">
        {!isCollapsed && (
          <p className="text-[11px] font-medium text-white/65 px-3 mb-3">Monitoring akademik</p>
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
                  end={item.path === '/'}
                  aria-label={isCollapsed ? item.label : undefined}
                  className={`flex min-h-11 items-center gap-3 px-3 py-2.5 rounded-md text-xs font-medium
                             transition-colors duration-150
                             ${isActive
                               ? 'bg-accent text-sidebar'
                               : 'text-white/75 hover:text-white hover:bg-white/10'
                             }
                             ${isCollapsed ? 'justify-center px-2.5' : ''}`}
                  title={isCollapsed ? item.label : undefined}
                >
                  <Icon size={18} className={`shrink-0 ${isActive ? 'text-sidebar' : ''}`} />
                  {!isCollapsed && <span>{item.label}</span>}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

    </aside>
  );
}
