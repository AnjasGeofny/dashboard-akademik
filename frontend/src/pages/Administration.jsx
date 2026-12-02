import { useState } from "react";
import { api } from "../services/api";
import useApi from "../hooks/useApi";
import { useFilters } from "../context/FilterContext";
import RecordForm, { labels, optionLabels } from "../components/RecordForm";
import { Link } from "react-router-dom";
import { FileInput, Pencil, Plus, Search, Trash2 } from "lucide-react";
import AdministrationTable from "../components/tables/AdministrationTable";
import ApiState from "../components/ApiState";
import DeleteConfirmationDialog from "../components/DeleteConfirmationDialog";
const fields = {
  "academic-years": [["name"], ["starts_on", "date"], ["ends_on", "date"]],
  semesters: [
    ["academic_year_id"],
    ["name", "select", ["ganjil", "genap"]],
    ["starts_on", "date"],
    ["ends_on", "date"],
    ["locked", "boolean"],
  ],
  classes: [
    ["academic_year_id"],
    ["code"],
    ["name"],
    ["grade_level", "number"],
    ["active", "boolean"],
  ],
  subjects: [["code"], ["name"], ["category"], ["active", "boolean"]],
  students: [
    ["nis"],
    ["nisn", "optional"],
    ["name"],
    ["gender", "select", ["L", "P"]],
    ["parent_name", "optional"],
    ["status", "select", ["active", "graduated", "inactive"]],
    ["graduation_year", "nullable-number"],
  ],
  enrollments: [["student_id"], ["semester_id"], ["class_id"]],
  "class-subjects": [["class_id"], ["semester_id"], ["subject_id"]],
  extracurriculars: [["name"], ["active", "boolean"]],
};
const titles = {
  "academic-years": "Tahun ajaran",
  semesters: "Semester",
  classes: "Kelas",
  subjects: "Mata pelajaran",
  students: "Siswa",
  enrollments: "Penempatan kelas",
  "class-subjects": "Mapel kelas",
  extracurriculars: "Ekstrakurikuler",
};
const studentDeletionDescription =
  "Akun, penempatan kelas, nilai, kehadiran, prestasi, ekstrakurikuler, dan dokumen siswa ikut dihapus.";
export default function Administration() {
  const [resource, setResource] = useState("academic-years"),
    [page, setPage] = useState(1),
    [search, setSearch] = useState(""),
    [editing, setEditing] = useState(null),
    [deletion, setDeletion] = useState(null),
    [initialAccount, setInitialAccount] = useState(null),
    [notice, setNotice] = useState("");
  const { refresh } = useFilters();
  const limit = 10;
  const searchable = [
    "students",
    "classes",
    "subjects",
    "extracurriculars",
  ].includes(resource);
  const result = useApi(
    `/${resource}?` + new URLSearchParams({ page, limit, search }),
  );
  const columnKeys =
    resource === "students"
      ? ["name", "nis", "nisn", "gender", "status"]
      : fields[resource].slice(0, 4).map(([key]) => key);
  async function save(data) {
    if (resource === "students") data.nisn = data.nisn || null;
    const response = await api(
      `/${resource}${editing.id ? "/" + editing.id : ""}`,
      {
        method: editing.id ? "PUT" : "POST",
        body: data,
      },
    );
    setInitialAccount(response.initial_account || null);
    setEditing(null);
    setNotice("Data berhasil disimpan.");
    result.reload();
    refresh();
  }
  async function remove(password) {
    if (resource === "students") {
      await api("/auth/reauthenticate", { method: "POST", body: { password } });
    }
    const { deleted } = await api(deletion.path, { method: "DELETE" });
    setDeletion(null);
    setEditing(null);
    if (resource === "students") setInitialAccount(null);
    if (deletion.bulk) {
      setNotice(deleted ? `${deleted} data siswa dihapus.` : "Belum ada data siswa.");
    } else {
      setNotice("Data berhasil dihapus.");
    }
    if (deletion.bulk || result.data?.data.length === 1) setPage(1);
    result.reload();
    refresh();
  }
  return (
    <section className="motion-panel space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold text-primary">
          {titles[resource]}
        </h2>
        <div className="flex flex-wrap gap-2">
          {resource === "students" && (
            <>
              <Link to="/data-management" className="btn-secondary gap-2">
                <FileInput size={16} />
                Impor data
              </Link>
              <button
                type="button"
                className="btn-secondary gap-2 border-danger/30 text-danger hover:bg-danger-light"
                onClick={() => setDeletion({ bulk: true, path: "/students", title: "Hapus semua data siswa?" })}
              >
                <Trash2 size={16} aria-hidden="true" />
                Hapus semua data siswa
              </button>
            </>
          )}
          {!editing && (
            <button
              className="btn-primary gap-2"
              onClick={() => setEditing({ active: true, status: "active" })}
            >
              <Plus size={16} />
              Tambah {titles[resource].toLowerCase()}
            </button>
          )}
        </div>
      </header>
      <div className="admin-toolbar">
        {searchable && (
          <label className="w-full sm:w-auto sm:flex-1">
            Cari {titles[resource].toLowerCase()}
            <span className="relative block">
              <Search
                size={16}
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
              />
              <input
                className="field pl-9"
                type="search"
                maxLength={100}
                value={search}
                placeholder={
                  resource === "students"
                    ? "Nama atau NIS siswa"
                    : "Masukkan nama"
                }
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </span>
          </label>
        )}
        <label className="w-full sm:w-64">
          Jenis data master
          <select
            className="field"
            value={resource}
            onChange={(e) => {
              setInitialAccount(null);
              setResource(e.target.value);
              setSearch("");
              setPage(1);
              setEditing(null);
              setNotice("");
            }}
          >
            {Object.entries(titles).map(([key, title]) => (
              <option key={key} value={key}>
                {title}
              </option>
            ))}
          </select>
        </label>
      </div>
      {editing && (
        <RecordForm
          key={`${resource}-${editing.id || "new"}`}
          fields={fields[resource]}
          initial={Object.fromEntries(
            Object.entries(editing).map(([k, v]) => [
              k,
              ["starts_on", "ends_on"].includes(k) ? v?.slice(0, 10) : v,
            ]),
          )}
          onSubmit={save}
          onCancel={() => setEditing(null)}
        />
      )}
      {initialAccount && (
        <section
          className="space-y-2 rounded-xl border border-border bg-card p-4"
          aria-label="Akun siswa baru"
        >
          <h3 className="font-semibold">
            Akun {initialAccount.name} sudah aktif
          </h3>
          <p>
            Username: <code>{initialAccount.nis}</code>
          </p>
          <p>
            Kata sandi awal: <code>{initialAccount.password}</code>
          </p>
          <p className="text-sm text-text-secondary">
            Salin sekarang dan sampaikan secara pribadi kepada siswa.
          </p>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setInitialAccount(null)}
          >
            Tutup dan hapus dari layar
          </button>
        </section>
      )}
      {notice && <p role="status">{notice}</p>}
      {deletion && (
        <DeleteConfirmationDialog
          title={deletion.title}
          description={deletion.bulk
            ? "Seluruh siswa dan alumni akan dihapus, termasuk saat daftar difilter. " + studentDeletionDescription
            : resource === "students" ? studentDeletionDescription : "Data ini akan dihapus secara permanen."}
          confirmLabel={deletion.bulk ? "Hapus semua siswa" : "Hapus data"}
          requirePassword={resource === "students"}
          onCancel={() => setDeletion(null)}
          onDelete={remove}
        />
      )}
      <ApiState {...result} retry={result.reload}>
        {result.data && (
          <AdministrationTable
            title={titles[resource]}
            limit={limit}
            rows={result.data.data}
            columns={columnKeys.map((key) => ({
              key,
              label: labels[key] || key,
              identity: resource === "students" && key === "name",
              render: (value, row) => {
                if (key === "status")
                  return (
                    <span
                      className={
                        value === "active"
                          ? "status-badge success"
                          : "status-badge bg-bg text-text-secondary"
                      }
                    >
                      {optionLabels[value] || value}
                    </span>
                  );
                if (key === "gender") return optionLabels[value] || value;
                if (key.endsWith("_id"))
                  return row[key.replace("_id", "_name")] || "Tidak tersedia";
                if (typeof value === "boolean") return value ? "Ya" : "Tidak";
                return value ?? "Belum tersedia";
              },
            }))}
            page={page}
            total={result.data.total}
            onPage={setPage}
            actions={(row) => {
              const name = row.name || row.student_name || row.subject_name || titles[resource];
              const qualifier = row.nis ? `NIS ${row.nis}` : row.academic_year_name || row.semester_name;
              const label = qualifier ? `${name} (${qualifier})` : name;
              return (
                <>
                  <button
                    type="button"
                    className="admin-action"
                    title="Ubah data"
                    aria-label={`Ubah ${label}`}
                    onClick={() => setEditing(row)}
                  >
                    <Pencil size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="admin-action text-danger hover:bg-danger-light hover:text-danger"
                    title="Hapus data"
                    aria-label={`Hapus ${label}`}
                    onClick={() =>
                      setDeletion({ path: `/${resource}/${row.id}`, title: `Hapus ${label}?` })
                    }
                  >
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </>
              );
            }}
          />
        )}
      </ApiState>
    </section>
  );
}
