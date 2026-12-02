import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";
import useApi from "../hooks/useApi";
import { optionLabels } from "../components/RecordForm";
import AccountVerification from "../components/AccountVerification";
import ApiState from "../components/ApiState";
import AdministrationTable from "../components/tables/AdministrationTable";
import DeleteConfirmationDialog from "../components/DeleteConfirmationDialog";
import {
  Search,
  Plus,
  Pencil,
  UserRoundCheck,
  UserRoundX,
  KeyRound,
  Trash2,
} from "lucide-react";

const roles = ["teacher", "management", "student"];
function AccountEditor({
  mode,
  row,
  category,
  busy,
  verified,
  submit,
  cancel,
}) {
  const role = row?.role || category;
  const [query, setQuery] = useState(""),
    [selected, setSelected] = useState(null);
  const selectStudent = mode !== "name" && role === "student";
  const candidates = useApi(
    selectStudent && query.trim()
      ? "/students?limit=20&search=" + encodeURIComponent(query.trim())
      : null,
  );
  return (
    <form
      className="max-w-lg space-y-3 rounded-xl border border-border bg-card p-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (busy || !verified) return;
        const values = Object.fromEntries(new FormData(e.currentTarget));
        if (mode === "name") submit({ name: values.name });
        else if (role === "student") {
          if (selected) submit({ role, student_id: selected.id });
        } else
          submit({ role, name: values.name, username: values.username });
      }}
    >
      <h3 className="font-semibold">
        {mode === "create"
          ? "Buat akun " + optionLabels[role]
          : "Ubah nama " + row.username}
      </h3>
      {(mode === "name" || (mode === "create" && !selectStudent)) && (
        <label className="block">
          Nama tampilan
          <input
            name="name"
            className="field"
            defaultValue={row?.name || ""}
            required
            maxLength={200}
          />
        </label>
      )}
      {mode === "create" && !selectStudent && (
        <label className="block">
          Username
          <input className="field" name="username" required maxLength={100} />
        </label>
      )}
      {selectStudent && (
        <>
          <label className="block">
            Cari siswa berdasarkan nama atau NIS
            <input
              className="field"
              value={query}
              maxLength={100}
              onChange={(e) => {
                setQuery(e.target.value);
                setSelected(null);
              }}
            />
          </label>
          {query.trim() && (
            <ApiState {...candidates} retry={candidates.reload}>
              {candidates.data && (
                <label className="block">
                  Siswa
                  <select
                    required
                    className="field"
                    value={selected?.id || ""}
                    onChange={(e) =>
                      setSelected(
                        candidates.data.data.find(
                          (r) => r.id === e.target.value,
                        ),
                      )
                    }
                  >
                    <option value="">Pilih siswa</option>
                    {candidates.data.data.map((r) => (
                      <option value={r.id} key={r.id}>
                        {r.nis} · {r.name}
                      </option>
                    ))}
                  </select>
                  {candidates.data.total > 20 &&
                    "Persempit pencarian untuk melihat siswa lainnya."}
                </label>
              )}
            </ApiState>
          )}
        </>
      )}
      <div className="flex gap-2">
        <button
          className="btn-primary"
          disabled={!verified || busy || (selectStudent && !selected)}
        >
          Simpan
        </button>
        <button
          className="btn-secondary"
          type="button"
          disabled={busy}
          onClick={cancel}
        >
          Batal
        </button>
      </div>
    </form>
  );
}
export default function AccountManagement() {
  const { user } = useAuth();
  const [category, setCategory] = useState("teacher"),
    [search, setSearch] = useState(""),
    [page, setPage] = useState(1);
  const [editor, setEditor] = useState(null),
    [deleting, setDeleting] = useState(null),
    [temporary, setTemporary] = useState(""),
    [verifiedUntil, setVerifiedUntil] = useState(0),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const limit = 10;
  const result = useApi(
    "/users?" + new URLSearchParams({ role: category, search, page, limit }),
  );
  const verified = verifiedUntil > 0;
  useEffect(() => {
    if (!verifiedUntil) return;
    const checkExpiry = () => {
      if (Date.now() < verifiedUntil) return;
      setVerifiedUntil(0);
      setNotice(
        "Verifikasi berakhir. Masukkan kembali kata sandi untuk melanjutkan.",
      );
    };
    const timer = window.setTimeout(
      checkExpiry,
      Math.max(0, verifiedUntil - Date.now()),
    );
    window.addEventListener("focus", checkExpiry);
    document.addEventListener("visibilitychange", checkExpiry);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("focus", checkExpiry);
      document.removeEventListener("visibilitychange", checkExpiry);
    };
  }, [verifiedUntil]);

  function openEditor(mode, row = null) {
    setEditor({ mode, row });
    setTemporary("");
    setError("");
    setNotice("");
  }
  async function run(fn) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await fn();
    } catch (e) {
      setError(e.message);
      if (e.code === "REAUTH_REQUIRED") setVerifiedUntil(0);
    } finally {
      setBusy(false);
    }
  }

  async function submit(body) {
    if (Date.now() >= verifiedUntil) {
      setVerifiedUntil(0);
      return;
    }
    await run(async () => {
      if (editor.mode === "create") {
        const r = await api("/users", { method: "POST", body });
        setTemporary(r.temporary_password);
      } else
        await api("/users/" + editor.row.id, { method: "PATCH", body });
      setEditor(null);
      setNotice("Data akun disimpan.");
      result.reload();
    });
  }
  async function removeAccount() {
    try {
      await api(`/users/${deleting.id}`, { method: "DELETE" });
    } catch (e) {
      if (e.code === "REAUTH_REQUIRED") setVerifiedUntil(0);
      throw e;
    }
    setDeleting(null);
    setTemporary("");
    setError("");
    setNotice("Akun berhasil dihapus.");
    if (editor?.row?.id === deleting.id) setEditor(null);
    if (page > 1 && result.data?.data.length === 1) setPage((p) => p - 1);
    result.reload();
  }
  return (
    <section className="motion-panel space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold text-primary">
          Akun {optionLabels[category].toLowerCase()}
        </h2>
        <button
          className="btn-primary gap-2"
          disabled={!verified || busy}
          onClick={() => openEditor("create")}
        >
          <Plus size={16} />
          Buat akun {optionLabels[category]}
        </button>
      </header>
      <div className="admin-toolbar">
        <label className="w-full sm:w-auto sm:flex-1">
          Cari akun
          <span className="relative block">
            <Search
              size={16}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
            />
            <input
              className="field pl-9"
              type="search"
              placeholder="Nama atau username"
              value={search}
              maxLength={100}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </span>
        </label>
        <label className="w-full sm:w-64">
          Peran akun
          <select
            className="field"
            value={category}
            disabled={busy}
            onChange={(e) => {
              setCategory(e.target.value);
              setSearch("");
              setPage(1);
              setEditor(null);
              setTemporary("");
              setError("");
              setNotice("");
            }}
          >
            {roles.map((role) => (
              <option key={role} value={role}>
                {optionLabels[role]}
              </option>
            ))}
          </select>
        </label>
      </div>
      {error && (
        <p role="alert" className="text-danger">
          {error}
        </p>
      )}
      {notice && <p role="status">{notice}</p>}
      {deleting && (
        <DeleteConfirmationDialog
          title={`Hapus akun ${deleting.username}?`}
          description={`Akun ${deleting.name} akan dihapus permanen dan seluruh sesi masuknya akan berakhir.`}
          confirmLabel="Hapus akun"
          onCancel={() => setDeleting(null)}
          onDelete={removeAccount}
        />
      )}
      {!verified && (
        <AccountVerification
          run={run}
          busy={busy}
          onVerified={(expiresAt) => {
            setVerifiedUntil(expiresAt);
            setNotice("Verifikasi berlaku lima menit.");
          }}
        />
      )}
      {editor && (
        <AccountEditor
          key={editor.mode + (editor.row?.id || category)}
          {...editor}
          verified={verified}
          category={category}
          submit={submit}
          cancel={() => setEditor(null)}
          busy={busy}
        />
      )}
      {temporary && (
        <div role="status" className="rounded-lg border border-border p-4">
          <p>
            Kata sandi sementara (24 jam). Salin dan sampaikan secara pribadi
            kepada pemilik akun.
          </p>
          <code className="block break-all py-3">{temporary}</code>
          <button className="btn-secondary" onClick={() => setTemporary("")}>
            Tutup dan hapus dari layar
          </button>
        </div>
      )}
      <ApiState {...result} retry={result.reload}>
        {result.data && (
          <AdministrationTable
            title={`Akun ${optionLabels[category]}`}
            limit={limit}
            rows={result.data.data}
            columns={[
              { key: "name", label: "Nama lengkap", identity: true },
              { key: "username", label: "Username" },
              {
                key: "role",
                label: "Peran",
                render: (v) => (
                  <span className="status-badge bg-primary-50 text-primary">
                    {optionLabels[v] || v}
                  </span>
                ),
              },
              {
                key: "active",
                label: "Status",
                render: (v, row) => (
                  <>
                    <span
                      className={
                        v
                          ? "status-badge success"
                          : "status-badge bg-bg text-text-muted"
                      }
                    >
                      {v ? "Aktif" : "Nonaktif"}
                    </span>
                    {row.role === "student" && row.uses_initial_password && (
                      <p className="text-xs text-text-secondary">
                        Masih memakai kata sandi awal
                      </p>
                    )}
                  </>
                ),
              },
            ]}
            actions={(row) => (
              <>
                {row.role !== "student" && (
                  <button
                    className="admin-action"
                    title="Ubah nama"
                    aria-label={`Ubah nama ${row.name}`}
                    disabled={!verified || busy}
                    onClick={() => openEditor("name", row)}
                  >
                    <Pencil size={16} />
                  </button>
                )}
                <button
                  className={`admin-action ${row.active ? "text-danger" : ""}`}
                  title={row.active ? "Nonaktifkan" : "Aktifkan"}
                  aria-label={`${row.active ? "Nonaktifkan" : "Aktifkan"} ${row.name}`}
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
                  {row.active ? (
                    <UserRoundX size={17} />
                  ) : (
                    <UserRoundCheck size={17} />
                  )}
                </button>
                {row.role !== "management" && (
                  <button
                    className="admin-action"
                    title="Reset kata sandi"
                    aria-label={`Reset kata sandi ${row.name}`}
                    disabled={!verified || busy}
                    onClick={() => {
                      if (window.confirm(`Reset kata sandi ${row.name}?`))
                        run(async () => {
                          const r = await api(
                            `/users/${row.id}/reset-password`,
                            { method: "POST" },
                          );
                          setTemporary(r.temporary_password);
                          result.reload();
                        });
                    }}
                  >
                    <KeyRound size={16} />
                  </button>
                )}
                <button
                  type="button"
                  className="admin-action text-danger hover:bg-danger-light hover:text-danger"
                  title={row.id === user.id ? "Akun sendiri tidak dapat dihapus" : "Hapus akun"}
                  aria-label={`Hapus akun ${row.name}`}
                  disabled={!verified || busy || row.id === user.id}
                  onClick={() => setDeleting(row)}
                >
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              </>
            )}
            page={page}
            total={result.data.total}
            onPage={setPage}
          />
        )}
      </ApiState>
    </section>
  );
}
