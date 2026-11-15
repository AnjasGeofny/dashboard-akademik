import { useFilters } from "../context/FilterContext";
export default function PeriodPicker({ compact = false }) {
  const {
    filters,
    updateFilter,
    academicYears,
    semesters,
    error,
    loading,
    refresh,
  } = useFilters();
  return (
    <section
      aria-label="Periode laporan"
      className={
        compact
          ? "grid grid-cols-2 gap-3 xl:min-w-80"
          : "flex flex-wrap items-end gap-4"
      }
    >
      <label className="text-sm">
        Tahun ajaran
        <select
          className="field"
          value={filters.academicYear || ""}
          onChange={(e) => updateFilter("academicYear", e.target.value)}
        >
          <option value="" disabled>
            Pilih tahun
          </option>
          {academicYears.map((y) => (
            <option key={y.id} value={y.id}>
              {y.name}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm">
        Semester
        <select
          className="field"
          value={filters.semester || ""}
          onChange={(e) => updateFilter("semester", e.target.value)}
        >
          <option value="" disabled>
            Pilih semester
          </option>
          {semesters
            .filter((s) => s.academic_year_id === filters.academicYear)
            .map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
                {s.locked ? " (terkunci)" : ""}
              </option>
            ))}
        </select>
      </label>
      {loading && <p role="status">Memuat periode…</p>}
      {error && (
        <button className="btn-secondary" onClick={refresh}>
          {error} · Coba lagi
        </button>
      )}
      {!loading && !error && !semesters.length && (
        <p className="text-sm text-text-secondary">
          Belum ada periode. Pengelola dapat menambahkannya melalui menu Impor
          Data.
        </p>
      )}
    </section>
  );
}
