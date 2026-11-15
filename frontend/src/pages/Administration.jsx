import { useState } from "react";
import { api } from "../services/api";
import useApi from "../hooks/useApi";
import { useFilters } from "../context/FilterContext";
import RecordForm, { labels } from "../components/RecordForm";
import ServerTable from "../components/ServerTable";
import ApiState from "../components/ApiState";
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
    ["homeroom_teacher", "optional"],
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
export default function Administration() {
  const [resource, setResource] = useState("academic-years"),
    [page, setPage] = useState(1),
    [editing, setEditing] = useState(null),
    [notice, setNotice] = useState("");
  const { refresh } = useFilters();
  const result = useApi(`/${resource}?page=${page}`);
  async function save(data) {
    if (resource === "students") data.nisn = data.nisn || null;
    await api(`/${resource}${editing.id ? "/" + editing.id : ""}`, {
      method: editing.id ? "PUT" : "POST",
      body: data,
    });
    setEditing(null);
    setNotice("Data berhasil disimpan.");
    result.reload();
    refresh();
  }
  return (
    <section className="space-y-4">
      <label className="block max-w-sm text-sm">
        Jenis data master
        <select
          className="field"
          value={resource}
          onChange={(e) => {
            setResource(e.target.value);
            setPage(1);
            setEditing(null);
            setNotice("");
          }}
        >
          {Object.entries(titles).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </label>
      <p className="text-sm text-text-secondary">
        Siapkan tahun ajaran, semester, kelas, siswa, penempatan, lalu mapel
        kelas sebelum mengimpor nilai.
      </p>
      {!editing && (
        <button
          className="btn-primary"
          onClick={() => setEditing({ active: true, status: "active" })}
        >
          Tambah {titles[resource].toLowerCase()}
        </button>
      )}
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
      {notice && <p role="status">{notice}</p>}
      <ApiState {...result} retry={result.reload}>
        {result.data && (
          <ServerTable
            rows={result.data.data}
            columns={fields[resource].slice(0, 4).map(([key]) => ({
              key,
              label: labels[key] || key,
              render: (v, row) =>
                key.endsWith("_id")
                  ? row[key.replace("_id", "_name")] || "Tidak tersedia"
                  : typeof v === "boolean"
                    ? v
                      ? "Ya"
                      : "Tidak"
                    : (v ?? "Belum tersedia"),
            }))}
            page={page}
            total={result.data.total}
            onPage={setPage}
            onSelect={setEditing}
          />
        )}
      </ApiState>
    </section>
  );
}
