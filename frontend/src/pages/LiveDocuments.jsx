import { useRef, useState } from "react";
import {
  Award,
  ArrowLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  FolderOpen,
  Save,
  Search,
  UserSearch,
  Users,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useFilters } from "../context/FilterContext";
import useApi from "../hooks/useApi";
import { api } from "../services/api";
import { driveFileId } from "../utils/drive";
import ApiState from "../components/ApiState";
import ClassDirectory from "../components/ClassDirectory";
import PeriodPicker from "../components/PeriodPicker";
import RecordPagination from "../components/RecordPagination";
import StudentAvatar from "../components/cards/StudentAvatar";

const types = [
  {
    id: "diploma",
    title: "E-Ijazah",
    description: "Dokumen ijazah elektronik siswa.",
  },
  {
    id: "tka",
    title: "Hasil TKA",
    description: "Hasil Tes Kemampuan Akademik siswa.",
  },
];
function DocumentCard({ type, studentId, record, canManage, reload }) {
  const [url, setUrl] = useState(record?.url || ""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [message, setMessage] = useState("");
  const pending = useRef(false);
  async function save(event) {
    event.preventDefault();
    if (pending.current) return;
    const value = url.trim();
    setError("");
    setMessage("");
    if (value && !driveFileId(value)) {
      setError(
        "Masukkan tautan file Google Drive yang valid, bukan tautan folder.",
      );
      return;
    }
    if (!value && !record) return;
    pending.current = true;
    setBusy(true);
    try {
      await api(`/document-links${record ? "/" + record.id : ""}`, {
        method: !value ? "DELETE" : record ? "PUT" : "POST",
        ...(!value
          ? {}
          : { body: { student_id: studentId, type: type.id, url: value } }),
      });
      setMessage(
        value
          ? "Tautan dokumen berhasil disimpan."
          : "Tautan dokumen telah dihapus.",
      );
      reload(
        value
          ? "Tautan dokumen berhasil disimpan."
          : "Tautan dokumen telah dihapus.",
      );
    } catch (e) {
      setError(e.message);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  async function open(download = false) {
    setError("");
    const target = window.open("about:blank", "_blank");
    if (!target) {
      setError("Izinkan tab baru di browser untuk membuka dokumen.");
      return;
    }
    target.opener = null;
    try {
      const result = await api(
        `/document-links/${record.id}/open?download=${download}`,
      );
      target.location.replace(result.url);
    } catch (e) {
      target.close();
      setError(e.message);
    }
  }
  return (
    <article className="space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <div className="rounded-xl bg-primary-50 p-3 text-primary">
          <FileText size={24} />
        </div>
        <div>
          <h2 className="text-base font-semibold">{type.title}</h2>
          <p className="mt-1 text-xs text-text-secondary">{type.description}</p>
        </div>
      </div>
      <span className={`status-badge ${record ? "success" : "warning"}`}>
        {record ? "Tersedia" : "Belum tersedia"}
      </span>
      {record ? (
        <div className="flex flex-wrap gap-3">
          <button
            className="btn-primary gap-2 text-xs"
            onClick={() => open(true)}
          >
            <Download size={16} />
            Unduh {type.title}
          </button>
          <button
            className="btn-secondary gap-2 text-xs"
            onClick={() => open()}
          >
            <ExternalLink size={16} />
            Lihat dokumen
          </button>
        </div>
      ) : (
        <p className="text-sm text-text-secondary">
          Dokumen belum ditambahkan oleh sekolah.
        </p>
      )}
      {canManage && !record?.file_id && (
        <form
          onSubmit={save}
          className="space-y-3 border-t border-border-light pt-5"
        >
          <label
            htmlFor={`link-${type.id}`}
            className="block text-xs font-semibold text-text-secondary"
          >
            Tautan file Google Drive
          </label>
          <input
            id={`link-${type.id}`}
            type="url"
            value={url}
            disabled={busy}
            onChange={(e) => {
              setUrl(e.target.value);
              setError("");
              setMessage("");
            }}
            placeholder="https://drive.google.com/file/d/.../view"
            className="field"
          />
          <p className="text-[11px] text-text-secondary">
            Kosongkan lalu simpan untuk menghapus tautan.
          </p>
          <button
            disabled={busy}
            className="btn-secondary gap-2 bg-primary-50 text-xs text-primary"
          >
            <Save size={15} />
            {busy ? "Menyimpan…" : "Simpan tautan"}
          </button>
        </form>
      )}
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="text-xs text-success">
          {message}
        </p>
      )}
    </article>
  );
}
function StudentDocuments({ studentId, selected, onBack }) {
  const { user } = useAuth();
  const [notice, setNotice] = useState("");
  const profile = useApi(`/students/${studentId}`),
    records = useApi(`/document-links?student_id=${studentId}`);
  return (
    <ApiState {...profile} retry={profile.reload}>
      {profile.data && (
        <>
          <section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <StudentAvatar student={profile.data.data} />
              <div className="min-w-0">
                <h2 className="break-words font-semibold">
                  {profile.data.data.name}
                </h2>
                <p className="mt-1 text-xs text-text-secondary">
                  NIS: {profile.data.data.nis}
                  {selected?.class_name && ` · Kelas ${selected.class_name}`}
                  {profile.data.data.status === "graduated" &&
                    ` · Alumni ${profile.data.data.graduation_year || "tahun belum ditentukan"}`}
                </p>
              </div>
            </div>
            {onBack && (
              <button className="btn-secondary gap-2 text-xs" onClick={onBack}>
                <UserSearch size={15} />
                Cari{" "}
                {profile.data.data.status === "graduated"
                  ? "alumni"
                  : "siswa"}{" "}
                lain
              </button>
            )}
          </section>
          {notice && (
            <p role="status" className="mt-4 text-xs text-success">
              {notice}
            </p>
          )}
          <ApiState {...records} retry={records.reload}>
            {records.data && (
              <div className="mt-5 grid gap-5 xl:grid-cols-2">
                {types.map((type) => {
                  const record = records.data.data.find(
                    (r) => r.type === type.id,
                  );
                  return (
                    <DocumentCard
                      key={`${studentId}:${type.id}:${record?.url || ""}`}
                      type={type}
                      studentId={studentId}
                      record={record}
                      canManage={user.role === "management"}
                      reload={(message) => {
                        setNotice(message);
                        records.reload();
                      }}
                    />
                  );
                })}
              </div>
            )}
          </ApiState>
          <p className="mt-5 text-xs text-text-secondary">
            Untuk dokumen yang ditautkan dari Google Drive, akun Google penerima
            memerlukan izin akses ke file.
          </p>
        </>
      )}
    </ApiState>
  );
}
function Roster({ mode, group, onBack, onSelect, semester }) {
  const [search, setSearch] = useState(""),
    [sort, setSort] = useState("name-asc"),
    [page, setPage] = useState(1);
  const params = new URLSearchParams({
    mode,
    search,
    sort: sort.split("-")[0],
    order: sort.split("-")[1],
    page,
    limit: 9,
    ...(mode === "active"
      ? { semester_id: semester, class_id: group.class_id }
      : { graduation_year: group.graduation_year ?? "unknown" }),
  });
  const result = useApi(`/document-roster?${params}`);
  return (
    <section
      aria-label={mode === "active" ? "Cari siswa" : "Cari alumni"}
      className="space-y-4 rounded-xl border border-border bg-card p-5"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
        <label className="min-w-0 flex-1 text-xs font-medium text-text-secondary">
          Cari {mode === "active" ? "siswa" : "alumni"}
          <div className="relative mt-1">
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
            />
            <input
              className="field pl-9"
              type="search"
              value={search}
              placeholder="Nama atau NIS"
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
        </label>
        <span className="flex min-h-11 items-center rounded-lg border border-border bg-bg px-4 text-xs font-semibold">
          {mode === "active"
            ? `Kelas ${group.label}`
            : `Angkatan ${group.graduation_year || "belum ditentukan"}`}
        </span>
        <button className="btn-secondary gap-2 text-xs" onClick={onBack}>
          <ArrowLeft size={14} />
          Ganti {mode === "active" ? "kelas" : "angkatan"}
        </button>
        <label className="text-xs font-medium text-text-secondary">
          Urutkan
          <select
            className="field"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
          >
            <option value="name-asc">Nama A–Z</option>
            <option value="name-desc">Nama Z–A</option>
            <option value="nis-asc">NIS naik</option>
            <option value="nis-desc">NIS turun</option>
          </select>
        </label>
      </div>
      <ApiState {...result} retry={result.reload}>
        {result.data && (
          <>
            <p className="text-xs text-text-secondary">
              {result.data.total} {mode === "active" ? "siswa" : "alumni"}
            </p>
            {!result.data.total && (
              <p className="p-6 text-center text-sm text-text-muted">
                Tidak ada siswa yang cocok dengan pencarian.
              </p>
            )}
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {result.data.data.map((s) => (
                <li key={s.id}>
                  <button
                    className="flex min-h-11 w-full items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 text-left hover:border-primary-100 hover:bg-primary-50/50"
                    onClick={() => onSelect(s)}
                  >
                    <StudentAvatar student={s} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">
                        {s.name}
                      </span>
                      <span className="block text-xs text-text-secondary">
                        NIS: {s.nis}
                      </span>
                    </span>
                    <ChevronRight
                      size={16}
                      className="shrink-0 text-text-muted"
                    />
                  </button>
                </li>
              ))}
            </ul>
            <RecordPagination
              page={page}
              total={result.data.total}
              limit={9}
              onPage={setPage}
            />
          </>
        )}
      </ApiState>
    </section>
  );
}
function StaffDocuments({ mode, semester }) {
  const [group, setGroup] = useState(null),
    [student, setStudent] = useState(null);
  const groups = useApi(
    mode === "graduated" || semester
      ? `/document-roster/groups?mode=${mode}&semester_id=${semester || ""}`
      : null,
  );
  if (student)
    return (
      <StudentDocuments
        studentId={student.id}
        selected={student}
        onBack={() => setStudent(null)}
      />
    );
  if (group)
    return (
      <Roster
        mode={mode}
        semester={semester}
        group={group}
        onBack={() => setGroup(null)}
        onSelect={setStudent}
      />
    );
  return (
    <ApiState {...groups} retry={groups.reload}>
      {groups.data &&
        (mode === "active" ? (
          <ClassDirectory key={semester} classes={groups.data.data} onSelect={setGroup} />
        ) : (
          <section
            aria-label="Pilih angkatan alumni"
            className="space-y-4 rounded-xl border border-border bg-card p-5"
          >
            <div className="flex items-center gap-2">
              <Award size={16} className="text-primary" />
              <h2 className="text-sm font-semibold">Pilih Angkatan Lulusan</h2>
            </div>
            {!groups.data.data.length && (
              <p className="text-sm text-text-secondary">
                Belum ada alumni yang tercatat.
              </p>
            )}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {groups.data.data.map((g) => (
                <button
                  key={g.graduation_year ?? "unknown"}
                  className="flex min-h-11 flex-col items-start rounded-xl border border-border bg-bg p-4 text-left hover:border-primary-light hover:bg-primary-50/50"
                  onClick={() => setGroup(g)}
                >
                  <span className="text-sm font-bold">
                    {g.graduation_year
                      ? `Angkatan ${g.graduation_year}`
                      : "Tahun lulus belum ditentukan"}
                  </span>
                  <span className="mt-1 text-xs text-text-secondary">
                    {g.total} alumni
                  </span>
                </button>
              ))}
            </div>
          </section>
        ))}
    </ApiState>
  );
}
export default function LiveDocuments() {
  const { user } = useAuth(),
    { filters } = useFilters();
  const [mode, setMode] = useState("active");
  const staff = user.role !== "student";
  return (
    <div className="space-y-6">
      <header className="@container overflow-hidden rounded-2xl border border-border bg-card">
        <div className={staff && mode === "active" ? "grid @[52rem]:grid-cols-[minmax(0,1fr)_22rem]" : undefined}>
          <div className="flex min-w-0 flex-1 items-center gap-3 px-4 py-5 sm:gap-4 sm:px-6 sm:py-6">
            <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary-50 text-primary sm:size-14">
              <FolderOpen size={27} strokeWidth={1.75} />
            </span>
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-primary sm:text-2xl">Dokumen Akademik</h1>
              <p className="mt-1 text-sm leading-relaxed text-text-secondary">
                Akses dan unduh E-Ijazah serta hasil TKA {staff ? "siswa" : "Anda"}.
              </p>
            </div>
          </div>
          {staff && mode === "active" && (
            <div className="flex min-w-0 flex-col justify-center border-t border-border-light bg-primary-50/40 px-4 py-4 sm:px-6 @[52rem]:border-l @[52rem]:border-t-0">
              <PeriodPicker />
            </div>
          )}
        </div>
        {staff && (
          <div
            role="group"
            aria-label="Kelompok siswa"
            className="flex gap-2 border-t border-border-light px-3 sm:gap-4 sm:px-5"
          >
            {[
              ["active", "Siswa Aktif", Users],
              ["graduated", "Alumni", Award],
            ].map(([id, label, Icon]) => (
              <button
                key={id}
                aria-pressed={mode === id}
                onClick={() => setMode(id)}
                className={`inline-flex min-h-12 flex-1 items-center justify-center gap-2 border-b-[3px] px-3 pt-1 text-sm font-medium focus-visible:-outline-offset-4 sm:flex-none ${mode === id ? "border-accent text-primary" : "border-transparent text-text-secondary hover:bg-primary-50/40 hover:text-primary"}`}
              >
                <Icon size={17} aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
        )}
      </header>
      {staff ? (
          <StaffDocuments
            key={`${mode}:${filters.semester}`}
            mode={mode}
            semester={filters.semester}
          />
      ) : (
        <StudentDocuments studentId={user.student_id} />
      )}
    </div>
  );
}
