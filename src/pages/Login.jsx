import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Eye, EyeOff, LogIn, Phone, ArrowLeft } from 'lucide-react';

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
    <div className="login-bg relative flex min-h-dvh items-center justify-center px-4 py-6 sm:px-6 sm:py-10">
      {/* Latar foto udara sekolah. Skala ekstra mencegah tepi blur membuka
          celah; layer overflow-hidden mencegah hasil skalanya memperluas
          area scroll halaman. */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <img
          src={`${import.meta.env.BASE_URL}login-bg.png`}
          alt=""
          aria-hidden="true"
          className="h-full w-full scale-110 object-cover opacity-50 blur-sm"
        />
      </div>
      {/* Vignette: menggelap di tepi layar, tetap terang di sekitar kartu */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(0,38,80,0.55)_70%,rgba(0,38,80,0.92)_100%)]"
      />
      <div className="relative z-10 flex w-full max-w-[460px] flex-col">
        {/* Kartu login */}
        <div className="rounded-2xl bg-card p-6 shadow-2xl shadow-black/40 sm:p-8">
          {/* Brand + judul */}
          <div className="mb-7">
            <img
              src={`${import.meta.env.BASE_URL}smaradha-logo.png`}
              alt="Logo SMARADHA — SMA Patra Dharma Balikpapan"
              className="mb-5 h-auto w-full max-w-[320px]"
            />
            <h2 className="text-center text-2xl font-semibold tracking-tight text-primary">{showRecovery ? 'Bantuan akun' : 'Dashboard Akademik'}</h2>
            <p className="mt-2 text-center text-xs leading-relaxed text-text-secondary">Gunakan akun sekolah. Orang tua menggunakan akun siswa.</p>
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
                className="inline-flex min-h-11 items-center px-1 -my-3 text-xs font-medium text-primary hover:underline disabled:opacity-50"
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
          <p className="mt-5 text-center text-xs text-text-muted">
            Versi demo dengan data contoh.
          </p>
        </div>
      </div>
    </div>
  );
}