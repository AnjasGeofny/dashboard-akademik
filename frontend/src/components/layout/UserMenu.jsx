import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, LogOut, UserRound } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const roleLabels = {
  management: 'Pengelola',
  teacher: 'Guru / Tenaga Kependidikan',
  student: 'Siswa / Orang Tua',
};

export default function UserMenu() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false), [busy, setBusy] = useState(false);
  const root = useRef(null), trigger = useRef(null), pending = useRef(false);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const dismissOutside = event => {
      if (!root.current?.contains(event.target)) setOpen(false);
    };
    const dismissEscape = event => {
      if (event.key === 'Escape') {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener('pointerdown', dismissOutside);
    document.addEventListener('focusin', dismissOutside);
    document.addEventListener('keydown', dismissEscape);
    return () => {
      document.removeEventListener('pointerdown', dismissOutside);
      document.removeEventListener('focusin', dismissOutside);
      document.removeEventListener('keydown', dismissEscape);
    };
  }, [open]);
  async function signOut() {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    try { await logout(); }
    finally { pending.current = false; setBusy(false); }
  }
  return <div ref={root} className="relative min-w-0">
    <button ref={trigger} type="button" aria-label={`Menu akun ${user?.name || ''}`} aria-expanded={open} aria-controls={id} onClick={() => setOpen(value => !value)} className="flex min-h-11 max-w-[170px] items-center gap-2 rounded-lg px-2 py-2 text-right transition-colors hover:bg-primary-50 sm:max-w-[280px] sm:px-3">
      <span className="min-w-0"><span className="block truncate text-xs font-semibold leading-tight text-text-primary">{user?.name}</span><span className="mt-1 block truncate text-[10px] font-medium text-text-muted">{roleLabels[user?.role] || 'Pengguna'}</span></span>
      <ChevronDown size={15} aria-hidden="true" className={`shrink-0 text-text-secondary transition-transform ${open ? 'rotate-180' : ''}`}/>
    </button>
    {open && <nav id={id} aria-label="Menu akun" className="absolute right-0 top-full mt-2 w-52 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-border bg-card p-1.5 shadow-lg">
      <Link to="/account" onClick={() => setOpen(false)} className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-xs font-medium text-text-primary hover:bg-primary-50"><UserRound size={16} aria-hidden="true"/>Keamanan Akun</Link>
      <button type="button" disabled={busy} onClick={signOut} className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-xs font-medium text-danger hover:bg-danger-light disabled:opacity-50"><LogOut size={16} aria-hidden="true"/>{busy ? 'Sedang keluar…' : 'Keluar'}</button>
    </nav>}
  </div>;
}
