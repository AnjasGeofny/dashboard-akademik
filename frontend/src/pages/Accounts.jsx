import { useState } from "react";
import { Eye, EyeOff, Shield } from "lucide-react";
import { api, clearSession } from "../services/api";

function PasswordField({ label, name, autoComplete, hint, ...limits }) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  const hintId = hint ? name + "-hint" : undefined;

  return (
    <div>
      <label htmlFor={name} className="text-sm font-medium text-text-primary">
        {label}
      </label>
      <div className="relative mt-1.5">
        <input
          id={name}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          aria-describedby={hintId}
          className="field mt-0 pr-14"
          required
          {...limits}
        />
        <button
          type="button"
          aria-label={`${visible ? "Sembunyikan" : "Tampilkan"} ${label.toLowerCase()}`}
          aria-controls={name}
          onClick={() => setVisible((value) => !value)}
          className="absolute inset-y-0 right-px flex w-11 items-center justify-center rounded-lg text-text-muted hover:text-primary"
        >
          <Icon size={18} aria-hidden="true" />
        </button>
      </div>
      {hint && (
        <p id={hintId} className="mt-2 text-xs text-text-secondary">
          {hint}
        </p>
      )}
    </div>
  );
}

export default function Accounts() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function password(event) {
    event.preventDefault();
    if (busy) return;
    const body = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      await api("/auth/change-password", { method: "POST", body });
      clearSession();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <header className="border-b border-border pb-5">
        <h1 className="text-2xl font-semibold tracking-tight text-primary sm:text-3xl">
          Keamanan akun
        </h1>
      </header>
      <div className="grid max-w-4xl gap-6 py-6 md:grid-cols-[minmax(14rem,1fr)_minmax(0,1.5fr)] md:gap-12 md:py-8">
        <div>
          <h2
            id="password-heading"
            className="flex items-center gap-2 text-lg font-semibold text-primary"
          >
            <Shield size={20} aria-hidden="true" />
            Ganti kata sandi
          </h2>
          <p className="mt-2 max-w-xs text-sm text-text-secondary">
            Setelah menyimpan, masuk kembali dengan kata sandi baru.
          </p>
        </div>
        <form
          onSubmit={password}
          aria-labelledby="password-heading"
          className="space-y-5"
        >
          <PasswordField
            label="Kata sandi sekarang"
            name="current_password"
            autoComplete="current-password"
          />
          <PasswordField
            label="Kata sandi baru"
            name="password"
            autoComplete="new-password"
            minLength={8}
            maxLength={128}
            hint="Gunakan 8–128 karakter."
          />
          <div className="space-y-3">
            {error && (
              <p role="alert" className="text-sm text-danger">
                {error}
              </p>
            )}
            <button
              type="submit"
              className="btn-primary w-full sm:w-auto"
              disabled={busy}
            >
              {busy ? "Menyimpan…" : "Simpan dan masuk ulang"}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
