import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { api } from "../services/api";
export default function AccountVerification({
  onVerified,
  run,
  busy,
  description = "Konfirmasi kata sandi untuk mengubah akun.",
}) {
  const [showPassword, setShowPassword] = useState(false);
  async function reauth(e) {
    e.preventDefault();
    const form = e.currentTarget,
      body = Object.fromEntries(new FormData(form));
    await run(async () => {
      const startedAt = Date.now();
      const result = await api("/auth/reauthenticate", {
        method: "POST",
        body,
      });
      form.reset();
      await onVerified(startedAt + result.valid_for_ms);
    });
  }
  return (
    <form
      onSubmit={reauth}
      className="flex flex-wrap items-center gap-3 rounded-xl border border-primary-100 bg-primary-50 px-4 py-3"
    >
      <div className="min-w-40 flex-1">
        <h3 className="font-semibold text-primary">Verifikasi identitas</h3>
        <p className="text-xs text-text-secondary">
          {description}
        </p>
      </div>
      <div className="relative w-full sm:w-48">
        <label htmlFor="verification-password" className="sr-only">Kata sandi</label>
        <input
          id="verification-password"
          className="field mt-0 pr-12"
          placeholder="Kata sandi"
          name="password"
          type={showPassword ? "text" : "password"}
          required
          autoComplete="current-password"
        />
        <button
          type="button"
          className="absolute right-1 top-1/2 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-lg text-text-muted hover:text-primary"
          aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
          aria-pressed={showPassword}
          onClick={() => setShowPassword((visible) => !visible)}
        >
          {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
      <button className="btn-secondary bg-card" disabled={busy}>
        Verifikasi ulang
      </button>
    </form>
  );
}
