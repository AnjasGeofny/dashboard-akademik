import { useEffect, useState } from "react";
import { allPages } from "../services/api";
export const labels = {
  name: "Nama",
  code: "Kode",
  starts_on: "Tanggal mulai",
  ends_on: "Tanggal selesai",
  academic_year_id: "Tahun ajaran",
  semester_id: "Semester",
  class_id: "Kelas",
  student_id: "Siswa",
  subject_id: "Mata pelajaran",
  grade_level: "Tingkat",
  homeroom_teacher: "Wali kelas",
  active: "Aktif",
  locked: "Terkunci",
  nis: "NIS",
  nisn: "NISN",
  gender: "Jenis kelamin",
  parent_name: "Nama orang tua",
  status: "Status",
  graduation_year: "Tahun lulus",
  category: "Kategori",
  extracurricular_id: "Ekstrakurikuler",
  role: "Peran",
  type: "Jenis",
  title: "Judul",
  level: "Tingkat lomba",
  rank: "Capaian",
  organizer: "Penyelenggara",
  date: "Tanggal",
  drive_url: "Tautan sertifikat Google Drive",
  url: "Tautan Google Drive",
  username: "Username",
};
const references = {
  academic_year_id: "academic-years",
  semester_id: "semesters",
  class_id: "classes",
  student_id: "students",
  subject_id: "subjects",
  extracurricular_id: "extracurriculars",
};
export const optionLabels = {
  management: "Pengelola",
  teacher: "Guru",
  student: "Siswa",
  active: "Aktif",
  inactive: "Nonaktif",
  graduated: "Lulus",
  diploma: "E-Ijazah",
  tka: "Hasil TKA",
  L: "Laki-laki",
  P: "Perempuan",
  "karya-ilmiah": "Karya ilmiah",
  olimpiade: "Olimpiade",
  peringkat: "Peringkat",
  olahraga: "Olahraga",
  seni: "Seni",
  organisasi: "Organisasi",
  keagamaan: "Keagamaan",
  lainnya: "Lainnya",
};
export function RecordInput({ field, value, onChange, options = [] }) {
  const [name, kind, choices] = field;
  return (
    <label className="block min-w-0 text-sm">
      {labels[name] || name}
      {kind === "boolean" ? (
        <input
          name={name}
          className="ml-3 h-5 w-5"
          type="checkbox"
          checked={!!value}
          onChange={(e) => onChange(e.target.checked)}
        />
      ) : kind === "select" || references[name] ? (
        <select
          name={name}
          className="field"
          required={kind !== "optional"}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
        >
          <option value="">Pilih {labels[name] || name}</option>
          {(choices || options).map((o) => (
            <option
              key={typeof o === "string" ? o : o.id}
              value={typeof o === "string" ? o : o.id}
            >
              {typeof o === "string"
                ? optionLabels[o] || o
                : `${o.nis ? o.nis + " · " : ""}${o.code ? o.code + " · " : ""}${o.label || o.name}`}
            </option>
          ))}
        </select>
      ) : (
        <input
          name={name}
          className="field"
          type={
            kind === "optional"
              ? "text"
              : kind === "nullable-number"
                ? "number"
                : kind || "text"
          }
          value={value ?? ""}
          required={!["optional", "nullable-number"].includes(kind)}
          maxLength={name.includes("url") ? 2000 : 200}
          onChange={(e) =>
            onChange(
              ["number", "nullable-number"].includes(kind)
                ? e.target.value === ""
                  ? null
                  : Number(e.target.value)
                : e.target.value,
            )
          }
        />
      )}
    </label>
  );
}
export default function RecordForm({
  fields,
  initial = {},
  onSubmit,
  onCancel,
}) {
  const [values, setValues] = useState(initial),
    [refs, setRefs] = useState({}),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [loading, setLoading] = useState(true),
    [retry, setRetry] = useState(0);
  const keys = fields
    .map((f) => f[0])
    .filter((k) => references[k])
    .join(",");
  useEffect(() => {
    const c = new AbortController();
    Promise.all(
      keys
        .split(",")
        .filter(Boolean)
        .map(async (k) => [k, await allPages(`/${references[k]}`, c.signal)]),
    )
      .then((rows) => {
        if (!c.signal.aborted) setRefs(Object.fromEntries(rows));
      })
      .catch((e) => {
        if (e.name !== "AbortError") setError(e.message);
      })
      .finally(() => {
        if (!c.signal.aborted) setLoading(false);
      });
    return () => c.abort();
  }, [keys, retry]);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const data = {};
      for (const [key, kind] of fields)
        data[key] =
          kind === "boolean"
            ? !!values[key]
            : (values[key] ?? (kind === "nullable-number" ? null : ""));
      await onSubmit(data);
    } catch (e) {
      setError(
        e.message +
          (e.details
            ? " " +
              e.details
                .map((d) => `${d.path?.join(".")}: ${d.message}`)
                .join("; ")
            : ""),
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      onSubmit={submit}
      className="space-y-4 rounded-xl border border-border bg-card p-5"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map((field) => (
          <RecordInput
            key={field[0]}
            field={field}
            value={values[field[0]]}
            onChange={(v) => setValues((old) => ({ ...old, [field[0]]: v }))}
            options={refs[field[0]]}
          />
        ))}
      </div>
      {loading && <p role="status">Memuat pilihan…</p>}
      {error && (
        <div role="alert" className="text-sm text-danger">
          {error}
          <button
            type="button"
            className="btn-secondary ml-2"
            onClick={() => {
              setError("");
              setLoading(true);
              setRetry((n) => n + 1);
            }}
          >
            Muat ulang pilihan
          </button>
        </div>
      )}
      <div className="flex flex-wrap gap-3">
        <button className="btn-primary" disabled={busy || loading}>
          {busy ? "Menyimpan…" : "Simpan"}
        </button>
        <button type="button" className="btn-secondary" onClick={onCancel}>
          Batal
        </button>
      </div>
    </form>
  );
}
