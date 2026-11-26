import { useState } from "react";
import { api, clearSession } from "../services/api";
export default function Accounts() {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function run(fn) {
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function password(e) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.currentTarget));
    await run(async () => {
      await api("/auth/change-password", { method: "POST", body });
      clearSession();
    });
  }
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-primary">Keamanan akun</h1>
      {error && (
        <p role="alert" className="text-danger">
          {error}
        </p>
      )}
      <form onSubmit={password} className="max-w-md space-y-3">
        <h2 className="font-semibold">Ganti kata sandi</h2>
        <label className="block text-sm">
          Kata sandi sekarang
          <input
            className="field"
            name="current_password"
            type="password"
            autoComplete="current-password"
            required
          />
        </label>
        <label className="block text-sm">
          Kata sandi baru
          <input
            className="field"
            name="password"
            type="password"
            minLength={15}
            maxLength={128}
            autoComplete="new-password"
            required
          />
        </label>
        <button className="btn-primary" disabled={busy}>
          Simpan dan masuk ulang
        </button>
      </form>
    </div>
  );
}
