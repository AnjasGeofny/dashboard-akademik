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
} from 'lucide-react';

const managementMenu = [
  { path: '/', label: 'Overview', icon: LayoutDashboard },
  { path: '/academic', label: 'Akademik', icon: GraduationCap },
  { path: '/attendance', label: 'Kehadiran', icon: CalendarCheck },
  { path: '/class', label: 'Kelas', icon: Users },
  { path: '/students', label: 'Siswa', icon: UserSearch },
  { path: '/achievements', label: 'Prestasi', icon: Trophy },
  { path: '/documents', label: 'Dokumen', icon: FolderOpen },
  { path: '/data-management', label: 'Import', icon: Database },
];

const studentMenu = [
  { path: '/my-dashboard', label: 'Dashboard', icon: User },
  { path: '/achievements', label: 'Prestasi', icon: Trophy },
  { path: '/documents', label: 'Dokumen', icon: FolderOpen },
];

// Guru: semua halaman lihat, tanpa Import Data (lihat App.jsx)
const teacherMenu = [
  { path: '/', label: 'Overview', icon: LayoutDashboard },
  { path: '/academic', label: 'Akademik', icon: GraduationCap },
  { path: '/attendance', label: 'Kehadiran', icon: CalendarCheck },
  { path: '/class', label: 'Kelas', icon: Users },
  { path: '/students', label: 'Siswa', icon: UserSearch },
  { path: '/achievements', label: 'Prestasi', icon: Trophy },
  { path: '/documents', label: 'Dokumen', icon: FolderOpen },
];

export default function MobileNav() {
  const { user } = useAuth();
  const location = useLocation();
  const menu = user?.role === 'student' ? studentMenu : user?.role === 'teacher' ? teacherMenu : managementMenu;

  return (
    <nav aria-label="Navigasi utama" className="mobile-nav md:hidden fixed bottom-0 left-0 right-0 bg-card/95 backdrop-blur-lg border-t border-border z-40 px-1 pb-2 pt-1.5 shadow-lg shadow-primary/5">
      <ul className="flex justify-around items-center">
        {menu.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path ||
            (item.path !== '/' && location.pathname.startsWith(item.path));
          return (
             <li key={item.path} className="min-w-0 flex-1">
              <NavLink
                to={item.path}
                className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 rounded-xl text-[9px] sm:text-[10px] font-medium
                           transition-all duration-200
                           ${isActive ? 'text-amber-800 bg-gold-50' : 'text-text-muted'}`}
              >
                <Icon size={20} />
                <span>{item.label}</span>
              </NavLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
