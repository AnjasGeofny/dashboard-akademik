import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { GraduationCap, Eye, EyeOff, LogIn, Phone, ArrowLeft } from 'lucide-react';

// TODO: ganti dengan nomor WhatsApp Tata Usaha sekolah yang sebenarnya sebelum rilis
const hotlineUrl = 'https://wa.me/6281234567890';

export default function Login() {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showRecovery, setShowRecovery] = useState(false);
  const [recoveryUsername, setRecoveryUsername] = useState('');
  const recoveryMessage = `Halo Tata Usaha SMA Patra Dharma, saya ingin mengajukan reset kata sandi Sistem Monitoring Akademik untuk NISN/username: ${recoveryUsername.trim()}. Mohon bantuan untuk proses verifikasi akun. Terima kasih.`;

  const handleSubmit = (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    setTimeout(() => {
      const result = login(username, password);
      if (!result.success) {
        setError(result.message);
      }
      setLoading(false);
    }, 600);
  };

  return (
    <div className="login-bg grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <aside className="flex flex-col justify-between bg-sidebar px-6 py-8 text-white sm:px-10 lg:min-h-dvh lg:p-14">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-md bg-accent text-sidebar"><GraduationCap size={24} /></div>
          <div><p className="text-base font-semibold">SIMONAKA</p><p className="text-xs text-white/75">SMA Patra Dharma Balikpapan</p></div>
        </div>
        <div className="max-w-md py-8 lg:py-16">
          <h1 className="text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">Sistem Monitoring<br />Akademik</h1>
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-white/80">Ikuti perkembangan nilai, kehadiran, dan prestasi siswa SMA Patra Dharma.</p>
        </div>
        <p className="hidden border-t border-white/20 pt-5 text-xs text-white/75 lg:block">Akses untuk pengelola, guru, siswa, dan orang tua.</p>
      </aside>
      <div className="flex items-center justify-center px-5 py-10 sm:px-10 lg:py-12">
      <div className="w-full max-w-sm">
        {/* Kartu login */}
        <div>
          {/* Logo */}
          <div className="mb-7">
            <h2 className="text-2xl font-semibold tracking-tight text-primary">{showRecovery ? 'Bantuan akun' : 'Masuk ke akun Anda'}</h2>
            <p className="mt-2 text-xs leading-relaxed text-text-secondary">Gunakan akun sekolah. Orang tua menggunakan akun siswa.</p>
          </div>

          {showRecovery ? (
            <section aria-labelledby="recovery-title" className="space-y-5">
              <div>
                <h3 id="recovery-title" className="text-base font-semibold text-text-primary">Lupa kata sandi?</h3>
                <p className="mt-2 text-xs leading-relaxed text-text-secondary">
                  Masukkan NISN atau username Anda. Tata Usaha akan membantu memverifikasi akun dan mengatur ulang kata sandi melalui WhatsApp.
                </p>
              </div>
              <div>
                <label htmlFor="recovery-username" className="block text-xs font-medium text-text-secondary mb-2">NISN / Username</label>
                <input
                  id="recovery-username"
                  type="text"
                  autoComplete="username"
                  value={recoveryUsername}
                  onChange={(event) => setRecoveryUsername(event.target.value)}
                  className="w-full min-h-11 px-3 py-3 bg-card border border-border rounded-md text-text-primary placeholder:text-text-muted text-sm"
                  placeholder="Masukkan NISN atau username"
                  aria-describedby="recovery-help"
                />
                <p id="recovery-help" className="mt-2 text-xs text-text-secondary">Jika lupa NISN atau username, gunakan tautan bantuan Tata Usaha di bawah.</p>
              </div>
              {recoveryUsername.trim() ? (
                <a
                  href={`${hotlineUrl}?text=${encodeURIComponent(recoveryMessage)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex min-h-11 items-center justify-center gap-2 rounded-md bg-primary px-4 py-3 text-sm font-medium text-white hover:bg-primary-light transition-colors"
                >
                  <Phone size={16} /> Hubungi TU via WhatsApp
                </a>
              ) : (
                <button type="button" disabled className="w-full rounded-md bg-bg border border-border px-4 py-3 text-sm font-medium text-text-muted">Hubungi TU via WhatsApp</button>
              )}
              <p className="text-xs leading-relaxed text-text-secondary">Nomor WhatsApp pada demo ini masih contoh. Pengaturan ulang kata sandi belum tersedia.</p>
              <button type="button" onClick={() => setShowRecovery(false)} className="flex min-h-11 items-center gap-2 text-xs font-medium text-primary hover:underline">
                <ArrowLeft size={14} /> Kembali ke login
              </button>
            </section>
          ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="login-username" className="block text-xs font-medium text-text-secondary mb-2">NISN / Username</label>
              <input
                id="login-username"
                autoComplete="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-3 py-3 bg-card border border-border rounded-md text-text-primary placeholder:text-text-muted text-sm"
                placeholder="Masukkan NISN atau username"
                required
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-medium text-text-secondary mb-2">Kata sandi</label>
              <div className="relative">
                <input
                  id="login-password"
                  autoComplete="current-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-3 bg-card border border-border rounded-md text-text-primary placeholder:text-text-muted text-sm pr-12"
                  placeholder="Masukkan kata sandi"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  aria-pressed={showPassword}
                  className="absolute right-1 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center text-text-muted hover:text-primary transition-colors"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div className="text-right">
              <button
                type="button"
                disabled={loading}
                onClick={() => { setRecoveryUsername(username); setError(''); setShowRecovery(true); }}
                className="min-h-11 text-xs font-medium text-primary hover:underline disabled:opacity-50"
              >
                Lupa kata sandi?
              </button>
            </div>

            {error && (
              <div role="alert" className="text-xs text-danger bg-danger-light rounded-md px-4 py-3 font-medium">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex min-h-12 items-center justify-center gap-2 px-4 py-3 bg-primary hover:bg-primary-light text-white font-medium rounded-md transition-colors disabled:opacity-60 text-sm"
            >
              {loading ? (
                <span role="status">Memeriksa akun...</span>
              ) : (
                <>
                  <LogIn size={16} />
                  <span>Masuk</span>
                </>
              )}
            </button>
          </form>
          )}

          {/* Hotline, sesuai catatan.md */}
          <div className="mt-5 pt-4 border-t border-border">
            <a
              href={hotlineUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-2 text-xs text-text-secondary hover:text-primary transition-colors"
            >
              <Phone size={12} />
              Bantuan Tata Usaha (nomor contoh)
            </a>
          </div>

          {/* Kredensial demo */}
          {!showRecovery && <div className="mt-5 pt-5 border-t border-border">
            <p className="text-xs text-text-secondary mb-3">Coba dengan akun demo</p>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => { setUsername('admin'); setPassword('admin123'); }}
                className="min-h-11 flex-1 px-3 py-2.5 rounded-md border border-border text-xs text-text-secondary hover:border-primary hover:text-primary transition-colors text-left"
              >
                <p className="font-semibold">Pengelola</p>
              </button>
              <button
                onClick={() => { setUsername('guru'); setPassword('guru123'); }}
                className="min-h-11 flex-1 px-3 py-2.5 rounded-md border border-border text-xs text-text-secondary hover:border-primary hover:text-primary transition-colors text-left"
              >
                <p className="font-semibold">Guru</p>
              </button>
              <button
                onClick={() => { setUsername('siswa'); setPassword('siswa123'); }}
                className="min-h-11 flex-1 px-3 py-2.5 rounded-md border border-border text-xs text-text-secondary hover:border-primary hover:text-primary transition-colors text-left"
              >
                <p className="font-semibold">Siswa</p>
              </button>
            </div>
          </div>}
        </div>

        <p className="text-xs text-text-muted mt-5">
          Versi demo dengan data contoh.
        </p>
      </div>
      </div>
    </div>
  );
}
