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
    <div className="login-bg flex items-center justify-center p-4">
      <div className="w-full max-w-md relative z-10">
        {/* Kartu login */}
        <div className="bg-white/10 backdrop-blur-xl rounded-2xl border border-white/15 p-8 shadow-2xl">
          {/* Logo */}
          <div className="text-center mb-8">
            <div className="w-20 h-20 rounded-2xl bg-accent flex items-center justify-center mx-auto mb-5 shadow-xl shadow-accent/30">
              <GraduationCap size={38} className="text-sidebar" />
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-white tracking-wide">SMA PATRA DHARMA</h1>
            <p className="text-sm text-white/60 mt-2 font-medium">
              Sistem Monitoring Akademik
            </p>
          </div>

          {showRecovery ? (
            <section aria-labelledby="recovery-title" className="space-y-5">
              <div>
                <h2 id="recovery-title" className="text-lg font-semibold text-white">Lupa kata sandi?</h2>
                <p className="mt-2 text-xs leading-relaxed text-white/70">
                  Masukkan NISN atau username Anda. Tata Usaha akan membantu memverifikasi akun dan mengatur ulang kata sandi melalui WhatsApp.
                </p>
              </div>
              <div>
                <label htmlFor="recovery-username" className="block text-xs font-semibold text-white/70 mb-2">NISN / Username</label>
                <input
                  id="recovery-username"
                  type="text"
                  autoComplete="username"
                  value={recoveryUsername}
                  onChange={(event) => setRecoveryUsername(event.target.value)}
                  className="w-full px-4 py-3 bg-white/8 border border-white/15 rounded-xl text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-accent/50 focus:border-accent text-sm"
                  placeholder="Masukkan NISN atau username"
                  aria-describedby="recovery-help"
                />
                <p id="recovery-help" className="mt-2 text-[11px] text-white/60">Jika lupa NISN atau username, gunakan tautan bantuan Tata Usaha di bawah.</p>
              </div>
              {recoveryUsername.trim() ? (
                <a
                  href={`${hotlineUrl}?text=${encodeURIComponent(recoveryMessage)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3 text-sm font-bold text-sidebar hover:bg-accent-light transition-colors"
                >
                  <Phone size={16} /> Hubungi TU via WhatsApp
                </a>
              ) : (
                <button type="button" disabled className="w-full rounded-xl bg-accent px-4 py-3 text-sm font-bold text-sidebar opacity-50">Hubungi TU via WhatsApp</button>
              )}
              <p className="text-[11px] leading-relaxed text-white/60">Pesan akan dibuka di WhatsApp untuk Anda kirim. Kata sandi belum berubah sampai reset diproses oleh admin.</p>
              <button type="button" onClick={() => setShowRecovery(false)} className="mx-auto flex items-center gap-2 text-xs font-semibold text-accent hover:text-accent-light">
                <ArrowLeft size={14} /> Kembali ke login
              </button>
            </section>
          ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold text-white/70 mb-2">NISN / Username</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-4 py-3 bg-white/8 border border-white/15 rounded-xl text-white
                           placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-accent/50
                           focus:border-accent transition-all text-sm font-medium"
                placeholder="Masukkan NISN atau username"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-white/70 mb-2">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3 bg-white/8 border border-white/15 rounded-xl text-white
                             placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-accent/50
                             focus:border-accent transition-all text-sm font-medium pr-11"
                  placeholder="Masukkan password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center text-white/60 hover:text-white transition-colors"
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
                className="text-xs font-semibold text-accent hover:text-accent-light transition-colors disabled:opacity-50"
              >
                Lupa kata sandi?
              </button>
            </div>

            {error && (
              <div className="text-xs text-red-300 bg-red-500/20 rounded-xl px-4 py-2.5 font-medium border border-red-400/20">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-accent hover:bg-accent-light
                         text-sidebar font-bold rounded-xl transition-all disabled:opacity-50 text-sm
                         shadow-lg shadow-accent/25 hover:shadow-xl hover:shadow-accent/30"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-sidebar/30 border-t-sidebar rounded-full animate-spin" />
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
          <div className="mt-5 pt-4 border-t border-white/10 text-center">
            <a
              href={hotlineUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-[11px] text-white/70 hover:text-accent transition-colors font-medium"
            >
              <Phone size={12} />
              Butuh bantuan? Hubungi Tata Usaha
            </a>
          </div>

          {/* Kredensial demo */}
          {!showRecovery && <div className="mt-5 pt-5 border-t border-white/10">
            <p className="text-[11px] text-white/60 mb-3 text-center font-semibold uppercase tracking-wider">Demo</p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={() => { setUsername('admin'); setPassword('admin123'); }}
                className="px-3 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/8
                           text-xs text-white/70 hover:text-white transition-all text-left"
              >
                <p className="font-semibold">Pengelola</p>
                <p className="text-white/60 mt-0.5">admin / admin123</p>
              </button>
              <button
                onClick={() => { setUsername('guru'); setPassword('guru123'); }}
                className="px-3 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/8
                           text-xs text-white/70 hover:text-white transition-all text-left"
              >
                <p className="font-semibold">Guru</p>
                <p className="text-white/60 mt-0.5">guru / guru123</p>
              </button>
              <button
                onClick={() => { setUsername('siswa'); setPassword('siswa123'); }}
                className="px-3 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/8
                           text-xs text-white/70 hover:text-white transition-all text-left"
              >
                <p className="font-semibold">Siswa</p>
                <p className="text-white/60 mt-0.5">siswa / siswa123</p>
              </button>
            </div>
          </div>}
        </div>

        <p className="text-center text-[10px] text-white/60 mt-6 font-medium">
          © 2025 SMA Patra Dharma Balikpapan · Capstone Project
        </p>
      </div>
    </div>
  );
}
