import { useState } from "react";
import { api, clearSession } from "../services/api";
import { useAuth } from "../context/AuthContext";
import useApi from "../hooks/useApi";
import RecordForm, { optionLabels } from "../components/RecordForm";
import ServerTable from "../components/ServerTable";
import ApiState from "../components/ApiState";
export default function Accounts() {
  const { user } = useAuth(),
    isManager = user.role === "management";
  const [page, setPage] = useState(1),
    [notice, setNotice] = useState(""),
    [error, setError] = useState(""),
    [creating, setCreating] = useState(false),
    [editingRole, setEditingRole] = useState(null),
    [temporary, setTemporary] = useState(""),
    [verified, setVerified] = useState(false),
    [busy, setBusy] = useState(false);
  const result = useApi(isManager ? `/users?page=${page}` : null);
  async function run(fn) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await fn();
    } catch (e) {
      setError(e.message);
      if (e.code === "REAUTH_REQUIRED") setVerified(false);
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
  async function reauth(e) {
    e.preventDefault();
    const form = e.currentTarget,
      body = Object.fromEntries(new FormData(form));
    await run(async () => {
      await api("/auth/reauthenticate", { method: "POST", body });
      setVerified(true);
      form.reset();
      setNotice("Verifikasi berlaku lima menit.");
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
      {notice && <p role="status">{notice}</p>}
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
      {isManager && (
        <>
          <form
            onSubmit={reauth}
            className="max-w-md space-y-3 border-t border-border pt-5"
          >
            <h2 className="font-semibold">Verifikasi untuk mengelola akun</h2>
            <label className="block text-sm">
              Kata sandi
              <input
                className="field"
                name="password"
                type="password"
                required
                autoComplete="current-password"
              />
            </label>
            <label className="block text-sm">
              Kode authenticator atau pemulihan
              <input
                className="field"
                name="code"
                required
                autoComplete="one-time-code"
              />
            </label>
            <button className="btn-primary" disabled={busy}>
              Verifikasi ulang
            </button>
          </form>
          {verified && (
            <div className="flex flex-wrap gap-3">
              <button className="btn-primary" onClick={() => setCreating(true)}>
                Buat akun
              </button>
              <button
                className="btn-secondary"
                disabled={busy}
                onClick={() => {
                  if (
                    window.confirm(
                      "Ganti authenticator? Anda akan keluar dan mendaftarkan ulang.",
                    )
                  )
                    run(async () => {
                      await api("/auth/mfa/reset", { method: "POST" });
                      clearSession();
                    });
                }}
              >
                Ganti authenticator saya
              </button>
            </div>
          )}
          {creating && (
            <RecordForm
              fields={[
                ["username"],
                ["name"],
                ["role", "select", ["management", "teacher", "student"]],
                ["student_id", "optional"],
              ]}
              onSubmit={async (body) => {
                const r = await api("/users", {
                  method: "POST",
                  body: { ...body, student_id: body.student_id || null },
                });
                setTemporary(r.temporary_password);
                setCreating(false);
                result.reload();
              }}
              onCancel={() => setCreating(false)}
            />
          )}
          {editingRole && (
            <RecordForm
              fields={[
                ["role", "select", ["management", "teacher", "student"]],
                ["student_id", "optional"],
              ]}
              initial={editingRole}
              onSubmit={async (body) => {
                await api(`/users/${editingRole.id}/role`, {
                  method: "PUT",
                  body: { ...body, student_id: body.student_id || null },
                });
                setEditingRole(null);
                setNotice("Peran diubah. Akun harus masuk kembali.");
                result.reload();
              }}
              onCancel={() => setEditingRole(null)}
            />
          )}
          {temporary && (
            <div role="status" className="rounded-lg border border-border p-4">
              <p>
                Kata sandi sementara (24 jam). Salin dan sampaikan secara
                pribadi kepada pemilik akun.
              </p>
              <code className="block break-all py-3">{temporary}</code>
              <button
                className="btn-secondary"
                onClick={() => setTemporary("")}
              >
                Tutup dan hapus dari layar
              </button>
            </div>
          )}
          <ApiState {...result} retry={result.reload}>
            {result.data && (
              <ServerTable
                rows={result.data.data}
                columns={[
                  { key: "username", label: "Username" },
                  { key: "name", label: "Nama" },
                  {
                    key: "role",
                    label: "Peran",
                    render: (v) => optionLabels[v] || v,
                  },
                  {
                    key: "active",
                    label: "Status",
                    render: (v) => (v ? "Aktif" : "Nonaktif"),
                  },
                  {
                    key: "id",
                    label: "Tindakan",
                    render: (_, row) => (
                      <div className="flex flex-wrap gap-2">
                        <button
                          className="btn-secondary"
                          disabled={!verified || busy || row.id === user.id}
                          onClick={() => setEditingRole(row)}
                        >
                          Ubah peran
                        </button>
                        <button
                          className="btn-secondary"
                          disabled={!verified || busy || row.id === user.id}
                          onClick={() =>
                            run(async () => {
                              await api(`/users/${row.id}`, {
                                method: "PATCH",
                                body: { active: !row.active },
                              });
                              result.reload();
                            })
                          }
                        >
                          {row.active ? "Nonaktifkan" : "Aktifkan"}
                        </button>
                        {row.role !== "management" && (
                          <button
                            className="btn-secondary"
                            disabled={!verified || busy}
                            onClick={() => {
                              if (
                                window.confirm(`Reset kata sandi ${row.name}?`)
                              )
                                run(async () => {
                                  const r = await api(
                                    `/users/${row.id}/reset-password`,
                                    { method: "POST" },
                                  );
                                  setTemporary(r.temporary_password);
                                });
                            }}
                          >
                            Reset kata sandi
                          </button>
                        )}
                      </div>
                    ),
                  },
                ]}
                page={page}
                total={result.data.total}
                onPage={setPage}
              />
            )}
          </ApiState>
        </>
      )}
    </div>
  );
}
