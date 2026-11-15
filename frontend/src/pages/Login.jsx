import { useRef, useState } from "react";
import { Eye, EyeOff, LogIn, ArrowLeft, Phone } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { api, clearSession } from "../services/api";
export default function Login() {
  const { login, verify, setUser, error: sessionError } = useAuth();
  const [stage, setStage] = useState("login"),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [setup, setSetup] = useState(null),
    [codes, setCodes] = useState(null),
    [next, setNext] = useState(null),
    [showPassword, setShowPassword] = useState(false),
    [showHelp, setShowHelp] = useState(false);
  const submitting = useRef(false);
  async function submit(event) {
    event.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    const values = Object.fromEntries(new FormData(event.currentTarget));
    try {
      if (stage === "password") {
        await api("/auth/change-password", { method: "POST", body: values });
        clearSession();
        setStage("login");
        setNotice("Kata sandi diperbarui. Silakan masuk kembali.");
        return;
      }
      const result =
        stage === "login"
          ? await login(values.username, values.password)
          : await verify(values.code);
      if (result.recovery_codes) {
        setCodes(result.recovery_codes);
        setNext(result);
        setStage("recovery");
      } else setStage(result.stage === "full" ? "login" : result.stage);
      if (result.stage === "mfa" && !result.mfa_enrolled)
        setSetup(await api("/auth/mfa/setup", { method: "POST" }));
    } catch (e) {
      setError(e.message);
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }
  return (
    <div className="login-bg relative flex min-h-dvh items-center justify-center px-4 py-6 sm:px-6 sm:py-10">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <img src={`${import.meta.env.BASE_URL}login-bg.png`} alt="" aria-hidden="true" className="h-full w-full scale-110 object-cover opacity-50 blur-sm" />
      </div>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(0,38,80,0.55)_70%,rgba(0,38,80,0.92)_100%)]" />
      <section className="relative z-10 w-full max-w-[460px] rounded-2xl bg-card p-6 shadow-2xl shadow-black/40 sm:p-8 space-y-5">
        <img
          src={`${import.meta.env.BASE_URL}smaradha-logo.png`}
          alt="SMA Patra Dharma"
          className="mb-5 h-auto w-full max-w-[320px]"
        />
        <h1 className="text-center text-2xl font-semibold tracking-tight text-primary">
          {showHelp ? "Bantuan akun" : stage === "login"
            ? "Dashboard Akademik"
            : stage === "mfa"
              ? "Verifikasi pengelola"
              : stage === "password"
                ? "Ganti kata sandi sementara"
                : "Simpan kode pemulihan"}
        </h1>
        <p className="text-center text-xs leading-relaxed text-text-secondary">Gunakan akun sekolah. Orang tua menggunakan akun siswa.</p>
        {notice && (
          <p role="status" className="text-xs text-success bg-success-light rounded-md px-4 py-3 font-medium">
            {notice}
          </p>
        )}
        {(error || sessionError) && (
          <p role="alert" className="text-xs text-danger bg-danger-light rounded-md px-4 py-3 font-medium">
            {error || sessionError}
          </p>
        )}
        {showHelp ? (
          <section className="space-y-5" aria-label="Bantuan akun">
            <h2 className="font-semibold text-text-primary">Lupa kata sandi?</h2>
            <p className="text-sm leading-relaxed text-text-secondary">Hubungi Tata Usaha SMA Patra Dharma untuk verifikasi identitas dan pengaturan ulang kata sandi. Siapkan NIS atau username akun Anda.</p>
            <button type="button" className="btn-secondary gap-2" onClick={() => setShowHelp(false)}><ArrowLeft size={16} /> Kembali ke login</button>
          </section>
        ) : stage === "recovery" ? (
          <>
            <p className="text-sm">
              Simpan kode berikut di tempat pribadi. Setiap kode hanya dapat
              digunakan sekali dan tidak ditampilkan lagi.
            </p>
            <pre className="overflow-auto rounded-lg bg-bg p-3 text-sm">
              {codes.join("\n")}
            </pre>
            <button
              className="btn-primary"
              onClick={() => {
                setCodes(null);
                if (next.user) setUser(next.user);
                else setStage(next.stage);
                setNext(null);
              }}
            >
              Saya sudah menyimpan kode
            </button>
          </>
        ) : (
          <form onSubmit={submit} className="space-y-5">
            {stage === "login" && (
              <>
                <label className="block text-xs font-medium text-text-secondary">
                  NIS / Username
                  <input
                    id="login-username"
                    name="username"
                    required
                    autoComplete="username"
                    className="field py-3 rounded-md"
                    placeholder="Masukkan NIS atau username"
                  />
                </label>
                <div>
                  <label htmlFor="login-password" className="block text-xs font-medium text-text-secondary">Kata sandi</label>
                  <div className="relative">
                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    required
                    maxLength={128}
                    autoComplete="current-password"
                    className="field py-3 pr-12 rounded-md"
                    placeholder="Masukkan kata sandi"
                  />
                    <button type="button" aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"} aria-pressed={showPassword} onClick={() => setShowPassword((v) => !v)} className="absolute right-1 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center text-text-muted hover:text-primary">{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button>
                  </div>
                </div>
                <div className="text-right"><button type="button" disabled={busy} className="inline-flex min-h-11 items-center text-xs font-medium text-primary hover:underline" onClick={() => setShowHelp(true)}>Lupa kata sandi?</button></div>
              </>
            )}
            {stage === "mfa" && (
              <>
                {setup && (
                  <div className="space-y-2 text-sm">
                    <p>
                      Tambahkan akun SIMONAKA di aplikasi authenticator
                      menggunakan kunci berikut, lalu masukkan kode enam digit.
                    </p>
                    <code className="block break-all rounded-lg bg-bg p-3">
                      {setup.secret}
                    </code>
                  </div>
                )}
                <label className="block text-sm">
                  Kode authenticator atau kode pemulihan
                  <input
                    name="code"
                    required
                    autoComplete="one-time-code"
                    maxLength={100}
                    className="field"
                  />
                </label>
              </>
            )}
            {stage === "password" && (
              <>
                <label className="block text-sm">
                  Kata sandi sementara
                  <input
                    name="current_password"
                    type="password"
                    required
                    autoComplete="current-password"
                    className="field"
                  />
                </label>
                <label className="block text-sm">
                  Kata sandi baru (15–128 karakter)
                  <input
                    name="password"
                    type="password"
                    required
                    minLength={15}
                    maxLength={128}
                    autoComplete="new-password"
                    className="field"
                  />
                </label>
              </>
            )}
            <button
              type="submit"
              disabled={busy}
              className="btn-primary w-full min-h-12 rounded-md gap-2"
            >
              {!busy && stage === "login" && <LogIn size={16} />}
              {busy
                ? "Memproses…"
                : stage === "login"
                  ? "Masuk"
                  : stage === "password"
                    ? "Simpan kata sandi"
                    : "Verifikasi"}
            </button>
            {stage !== "login" && (
              <button
                type="button"
                className="btn-secondary w-full"
                onClick={() => {
                  setStage("login");
                  setSetup(null);
                  setError("");
                }}
              >
                Kembali ke login
              </button>
            )}
          </form>
        )}
        {!showHelp && <div className="mt-5 pt-4 border-t border-border"><button type="button" className="inline-flex min-h-11 items-center gap-2 text-xs text-text-secondary hover:text-primary" onClick={() => setShowHelp(true)}><Phone size={14} /> Bantuan Tata Usaha</button></div>}
      </section>
    </div>
  );
}
