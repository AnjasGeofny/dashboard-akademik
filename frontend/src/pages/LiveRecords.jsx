import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import useApi from "../hooks/useApi";
import { api } from "../services/api";
import StudentPicker from "../components/StudentPicker";
import RecordForm, { optionLabels } from "../components/RecordForm";
import ApiState from "../components/ApiState";
import ServerTable from "../components/ServerTable";
import {
  GraduationCap,
  Trophy,
  Medal,
  Users,
  Plus,
  UserSearch,
} from "lucide-react";
import AchievementStudentPicker from "../components/AchievementStudentPicker";
import AchievementCards from "../components/AchievementCards";
import RecordPagination from "../components/RecordPagination";
import StudentAvatar from "../components/cards/StudentAvatar";
const achievementFields = [
  ["title"],
  [
    "category",
    "select",
    [
      "olimpiade",
      "peringkat",
      "karya-ilmiah",
      "olahraga",
      "seni",
      "organisasi",
      "keagamaan",
      "lainnya",
    ],
  ],
  [
    "level",
    "select",
    ["Sekolah", "Kota", "Provinsi", "Nasional", "Internasional"],
  ],
  ["rank"],
  ["organizer", "optional"],
  ["date", "date"],
  ["drive_url", "optional"],
];
function StudentRecords({ student, documents, onBack }) {
  const { user } = useAuth(),
    canManage = user.role === "management",
    studentId = student.id;
  const [tab, setTab] = useState("academic"),
    [category, setCategory] = useState(""),
    [editing, setEditing] = useState(null),
    [page, setPage] = useState(1),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false),
    [fileId, setFileId] = useState(null);
  const resource = documents
    ? "document-links"
    : tab === "extracurricular"
      ? "extracurricular-memberships"
      : "achievements";
  const result = useApi(
    `/${resource}?student_id=${studentId}&page=${page}&limit=${documents ? 50 : 12}${resource === "achievements" ? "&type=" + tab + "&category=" + encodeURIComponent(category) : ""}`,
  );
  const summary = useApi(
    documents ? null : `/achievements/summary?student_id=${studentId}`,
  );
  const profile = useApi(`/students/${studentId}`);
  const person = { ...student, ...profile.data?.data };
  const rows = result.data?.data || [];
  async function save(data) {
    const body = { ...data, student_id: studentId };
    if (resource === "achievements") {
      body.type = tab;
      body.file_id = data.drive_url ? null : fileId || editing.file_id || null;
      body.drive_url = body.drive_url || null;
    }
    await api(`/${resource}${editing.id ? "/" + editing.id : ""}`, {
      method: editing.id ? "PUT" : "POST",
      body,
    });
    setEditing(null);
    setFileId(null);
    setNotice("Catatan tersimpan.");
    result.reload();
    summary.reload();
  }
  async function upload(e) {
    const file = e.target.files[0];
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const body = new FormData();
      body.append("file", file);
      const r = await api(`/files/${studentId}`, { method: "POST", body });
      setFileId(r.id);
      setNotice("Sertifikat diunggah. Simpan formulir untuk menautkannya.");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function open(row) {
    setError("");
    const target = window.open("about:blank", "_blank");
    if (!target) {
      setError("Izinkan tab baru di browser untuk membuka dokumen.");
      return;
    }
    target.opener = null;
    try {
      const r = documents
        ? await api(`/document-links/${row.id}/open`)
        : row.file_id
          ? await api(`/files/${row.file_id}/url`)
          : { url: row.drive_url };
      if (r.url) target.location.replace(r.url);
      else target.close();
    } catch (e) {
      target.close();
      setError(e.message);
    }
  }
  async function remove(row) {
    if (!window.confirm("Hapus catatan ini?")) return;
    try {
      await api(`/${resource}/${row.id}`, { method: "DELETE" });
      result.reload();
      summary.reload();
      setPage(1);
      setNotice("Catatan dihapus.");
    } catch (e) {
      setError(e.message);
    }
  }
  const fields = documents
    ? [
        ["type", "select", ["diploma", "tka"]],
        ["url", "url"],
      ]
    : tab === "extracurricular"
      ? [
          ["extracurricular_id"],
          ["academic_year_id"],
          ["role"],
          ["status", "select", ["Aktif", "Selesai"]],
        ]
      : achievementFields.map((field) =>
          field[0] === "category"
            ? [
                "category",
                "select",
                tab === "academic"
                  ? ["olimpiade", "peringkat", "karya-ilmiah", "lainnya"]
                  : ["olahraga", "seni", "organisasi", "keagamaan", "lainnya"],
              ]
            : field,
        );
  const columns = documents
    ? [
        {
          key: "type",
          label: "Dokumen",
          render: (v) => (v === "diploma" ? "E-Ijazah" : "Hasil TKA"),
        },
      ]
    : tab === "extracurricular"
      ? [
          { key: "name", label: "Ekstrakurikuler" },
          { key: "academic_year", label: "Tahun ajaran" },
          { key: "role", label: "Peran" },
          { key: "status", label: "Status" },
        ]
      : [
          { key: "title", label: "Prestasi" },
          {
            key: "category",
            label: "Kategori",
            render: (v) => optionLabels[v] || v,
          },
          { key: "rank", label: "Capaian" },
          { key: "date", label: "Tanggal", render: (v) => v.slice(0, 10) },
        ];
  if (canManage || documents || tab !== "extracurricular")
    columns.push({
      key: "id",
      label: "Tindakan",
      render: (_, row) => (
        <div className="flex flex-wrap gap-2">
          {(documents || row.file_id || row.drive_url) && (
            <button className="btn-secondary" onClick={() => open(row)}>
              Lihat dokumen
            </button>
          )}
          {canManage && (
            <>
              <button
                className="btn-secondary"
                onClick={() => {
                  setEditing(row);
                  setFileId(null);
                }}
              >
                Ubah
              </button>
              <button className="btn-secondary" onClick={() => remove(row)}>
                Hapus
              </button>
            </>
          )}
        </div>
      ),
    });
  const addButton = canManage && !editing && (
    <button
      className="btn-primary gap-2 bg-accent text-primary hover:bg-accent-light"
      onClick={() => {
        setEditing({ role: "Anggota", status: "Aktif" });
        setFileId(null);
      }}
    >
      <Plus size={16} />
      Tambah{" "}
      {documents
        ? "tautan dokumen"
        : tab === "extracurricular"
          ? "keikutsertaan"
          : tab === "academic"
            ? "prestasi akademik"
            : "prestasi non-akademik"}
    </button>
  );
  return (
    <section className="space-y-5">
      {documents ? (
        <h2 className="text-lg font-semibold">{student.name || "Data saya"}</h2>
      ) : (
        <>
          <header className="flex flex-col gap-6 border-b border-border pb-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-primary">
                Prestasi siswa
              </h1>
              <p className="mt-2 max-w-xl text-xs leading-relaxed text-text-secondary">
                Lihat prestasi akademik, non-akademik, dan ekstrakurikuler yang
                diikuti siswa, termasuk kegiatan keagamaan.
              </p>
            </div>
            <div className="shrink-0 text-center">
              <p className="text-xl font-bold text-primary">
                {summary.data?.summary.total ?? "—"}
              </p>
              <p className="text-xs text-text-secondary">Total prestasi</p>
            </div>
          </header>
          <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-4">
              <StudentAvatar student={person} size="lg" />
              <div className="min-w-0">
                <h2 className="break-words text-lg font-semibold text-text-primary">
                  {person.name || "Data saya"}
                </h2>
                <p className="mt-1 text-xs text-text-secondary">
                  NIS: {person.nis || "—"}
                  {student.class_name && ` · ${student.class_name}`}
                </p>
              </div>
            </div>
            {onBack && (
              <button className="btn-secondary gap-2" onClick={onBack}>
                <UserSearch size={16} />
                Cari siswa lain
              </button>
            )}
          </div>
          <ApiState {...summary} retry={summary.reload}>
            {summary.data && (
              <div className="grid gap-4 sm:grid-cols-2">
                {[
                  [
                    GraduationCap,
                    "Prestasi akademik",
                    summary.data.summary.academic,
                  ],
                  [
                    Trophy,
                    "Prestasi non-akademik",
                    summary.data.summary.non_academic,
                  ],
                ].map(([Icon, label, count]) => (
                  <div
                    key={label}
                    className="flex items-center gap-4 rounded-xl border border-border bg-card p-5"
                  >
                    <span
                      className={`flex h-12 w-12 items-center justify-center rounded-xl ${Icon === Trophy ? "bg-gold-100 text-amber-800" : "bg-primary-50 text-primary"}`}
                    >
                      <Icon size={24} />
                    </span>
                    <div>
                      <p className="text-xs text-text-secondary">{label}</p>
                      <p className="mt-1 text-2xl font-bold text-text-primary">
                        {count}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ApiState>
        </>
      )}
      {!documents && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <nav
            aria-label="Prestasi dan ekstrakurikuler"
            className="flex w-fit max-w-full flex-wrap gap-1 rounded-xl border border-border bg-card p-1.5"
          >
            {[
              ["academic", "Akademik", GraduationCap],
              ["non-academic", "Non-Akademik", Medal],
              ["extracurricular", "Ekstrakurikuler", Users],
            ].map(([id, label, Icon]) => (
              <button
                className={`inline-flex min-h-11 items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold transition-colors ${tab === id ? "bg-primary text-white" : "text-text-secondary hover:bg-bg"}`}
                key={id}
                aria-pressed={tab === id}
                onClick={() => {
                  setTab(id);
                  setEditing(null);
                  setFileId(null);
                  setPage(1);
                  setCategory("");
                  setNotice("");
                }}
              >
                <Icon size={16} />
                {label}
              </button>
            ))}
          </nav>
          {addButton}
        </div>
      )}
      {!documents && tab !== "extracurricular" && (
        <div className="flex flex-wrap gap-2" aria-label="Kategori prestasi">
          {[
            "",
            ...(tab === "academic"
              ? ["olimpiade", "peringkat", "karya-ilmiah", "lainnya"]
              : ["olahraga", "seni", "organisasi", "keagamaan", "lainnya"]),
          ].map((value) => (
            <button
              key={value}
              aria-pressed={category === value}
              className={`min-h-11 rounded-lg border px-3 py-2 text-xs font-medium ${category === value ? "border-primary bg-primary-50 text-primary" : "border-border bg-card text-text-secondary hover:bg-bg"}`}
              onClick={() => {
                setCategory(value);
                setPage(1);
              }}
            >
              {value ? optionLabels[value] || value : "Semua"}{" "}
              <span className="ml-1">
                (
                {value
                  ? (summary.data?.categories.find(
                      (c) => c.type === tab && c.category === value,
                    )?.total ?? 0)
                  : (summary.data?.summary[
                      tab === "academic" ? "academic" : "non_academic"
                    ] ?? 0)}
                )
              </span>
            </button>
          ))}
        </div>
      )}
      {error && (
        <p role="alert" className="text-danger">
          {error}
        </p>
      )}
      {notice && <p role="status">{notice}</p>}
      {documents && addButton}
      {editing && (
        <>
          {resource === "achievements" && (
            <label className="block text-sm">
              Unggah sertifikat (opsional, maks. 1 MB)
              <input
                type="file"
                className="field"
                accept=".pdf,.jpg,.jpeg,.png,.webp"
                disabled={busy}
                onChange={upload}
              />
              <span className="text-xs text-text-secondary">
                Gunakan unggahan atau tautan Google Drive, bukan keduanya.
              </span>
            </label>
          )}
          <RecordForm
            key={editing.id || "new"}
            fields={fields}
            initial={{ ...editing, date: editing.date?.slice(0, 10) }}
            onSubmit={async (data) => {
              if (busy) throw new Error("Tunggu unggahan selesai.");
              await save(data);
            }}
            onCancel={() => setEditing(null)}
          />
        </>
      )}
      <ApiState {...result} retry={result.reload}>
        {result.data &&
          (documents ? (
            <ServerTable
              rows={rows}
              columns={columns}
              page={page}
              total={result.data.total}
              onPage={setPage}
            />
          ) : (
            <>
              {tab === "extracurricular" && (
                <h3 className="mb-3 text-sm font-semibold text-text-primary">
                  Ekstrakurikuler yang diikuti
                </h3>
              )}
              <AchievementCards
                rows={rows}
                extracurricular={tab === "extracurricular"}
                canManage={canManage}
                onEdit={(row) => {
                  setEditing(row);
                  setFileId(null);
                }}
                onRemove={remove}
                onOpen={open}
              />
              <div className="mt-4">
                <RecordPagination
                  page={page}
                  total={result.data.total}
                  onPage={setPage}
                />
              </div>
            </>
          ))}
      </ApiState>
    </section>
  );
}
export default function LiveRecords({ documents = false }) {
  const [selectedClass, setSelectedClass] = useState(null);
  const { user } = useAuth(),
    [student, setStudent] = useState(
      user.role === "student" ? { id: user.student_id, name: user.name } : null,
    );
  return (
    <div className="space-y-6">
      {(documents || !student) && (
        <header>
          <h1 className="text-2xl font-semibold tracking-tight text-primary">
            {documents ? "Dokumen siswa" : "Prestasi siswa"}
          </h1>
          {!documents && (
            <p className="mt-2 text-xs leading-relaxed text-text-secondary">
              Lihat prestasi akademik, non-akademik, dan ekstrakurikuler yang
              diikuti siswa, termasuk kegiatan keagamaan.
            </p>
          )}
        </header>
      )}
      {student ? (
        <>
          {documents && user.role !== "student" && (
            <button className="btn-secondary" onClick={() => setStudent(null)}>
              Cari siswa lain
            </button>
          )}
          <StudentRecords
            key={student.id}
            student={student}
            documents={documents}
            onBack={
              user.role !== "student" ? () => setStudent(null) : undefined
            }
          />
        </>
      ) : documents ? (
        <StudentPicker onSelect={setStudent} />
      ) : (
        <AchievementStudentPicker
          onSelect={setStudent}
          selectedClass={selectedClass}
          onClass={setSelectedClass}
        />
      )}
    </div>
  );
}
