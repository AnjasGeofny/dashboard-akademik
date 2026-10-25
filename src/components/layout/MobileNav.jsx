import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useEffect, useRef, useState } from 'react';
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
  Menu,
  X,
} from 'lucide-react';

const managementMenu = [
  { path: '/', label: 'Ringkasan', icon: LayoutDashboard },
  { path: '/academic', label: 'Akademik', icon: GraduationCap },
  { path: '/attendance', label: 'Kehadiran', icon: CalendarCheck },
  { path: '/class', label: 'Kelas', icon: Users },
  { path: '/students', label: 'Siswa', icon: UserSearch },
  { path: '/achievements', label: 'Prestasi', icon: Trophy },
  { path: '/documents', label: 'Dokumen', icon: FolderOpen },
  { path: '/data-management', label: 'Impor', icon: Database },
];

const studentMenu = [
  { path: '/my-dashboard', label: 'Dashboard', icon: User },
  { path: '/achievements', label: 'Prestasi', icon: Trophy },
  { path: '/documents', label: 'Dokumen', icon: FolderOpen },
];

// Guru: semua halaman lihat, tanpa Import Data (lihat App.jsx)
const teacherMenu = [
  { path: '/', label: 'Ringkasan', icon: LayoutDashboard },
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
  const [expanded, setExpanded] = useState(false);
  const navRef = useRef(null);
  const toggleRef = useRef(null);
  const primaryMenu = menu.length > 5 ? menu.slice(0, 4) : menu;
  const moreMenu = menu.length > 5 ? menu.slice(4) : [];
  const isCurrent = (path) => location.pathname === path || (path !== '/' && location.pathname.startsWith(path));

  useEffect(() => {
    if (!expanded) return;
    const dismiss = (event) => {
      if (event.type === 'keydown' && event.key === 'Escape') {
        setExpanded(false);
        toggleRef.current?.focus();
      } else if (event.type === 'pointerdown' && !navRef.current?.contains(event.target)) {
        setExpanded(false);
      }
    };
    document.addEventListener('keydown', dismiss);
    document.addEventListener('pointerdown', dismiss);
    return () => {
      document.removeEventListener('keydown', dismiss);
      document.removeEventListener('pointerdown', dismiss);
    };
  }, [expanded]);

  return (
    <nav ref={navRef} aria-label="Navigasi utama" className="mobile-nav md:hidden fixed bottom-0 left-0 right-0 bg-card border-t border-border z-40 px-2 pt-1.5">
      {expanded && (
        <div id="mobile-more" className="absolute bottom-full left-2 right-2 mb-2 rounded-lg border border-border bg-card p-3 shadow-lg">
          <p className="px-3 pb-2 text-xs text-text-secondary">Menu lainnya</p>
          <ul className="grid grid-cols-2 gap-2">
            {moreMenu.map(({ path, label, icon: Icon }) => (
              <li key={path}>
                <NavLink to={path} onClick={() => setExpanded(false)} className={`flex min-h-12 items-center gap-2 rounded-md px-3 text-xs font-medium ${isCurrent(path) ? 'bg-primary-50 text-primary' : 'text-text-secondary hover:bg-bg'}`}>
                  <Icon size={18} aria-hidden="true" />{label}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      )}
      <ul className="flex justify-around items-center gap-1">
        {primaryMenu.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path ||
            (item.path !== '/' && location.pathname.startsWith(item.path));
          return (
             <li key={item.path} className="min-w-0 flex-1">
              <NavLink
                to={item.path}
                end={item.path === '/'}
                onClick={() => setExpanded(false)}
                className={`flex min-h-12 flex-col items-center justify-center gap-1 px-1 py-1.5 rounded-md text-[10px] font-medium
                           transition-colors
                           ${isActive ? 'text-primary bg-primary-50' : 'text-text-muted'}`}
              >
                <Icon size={20} />
                <span>{item.label}</span>
              </NavLink>
            </li>
          );
        })}
        {moreMenu.length > 0 && (
          <li className="min-w-0 flex-1">
            <button ref={toggleRef} type="button" aria-expanded={expanded} aria-controls="mobile-more" onClick={() => setExpanded(!expanded)} className={`flex min-h-12 w-full flex-col items-center justify-center gap-1 rounded-md px-1 py-1.5 text-[10px] font-medium ${expanded || moreMenu.some((item) => isCurrent(item.path)) ? 'bg-primary-50 text-primary' : 'text-text-muted'}`}>
              {expanded ? <X size={20} /> : <Menu size={20} />}
              <span>{expanded ? 'Tutup' : 'Lainnya'}</span>
            </button>
          </li>
        )}
      </ul>
    </nav>
  );
}
