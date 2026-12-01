import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useFilters } from "../context/FilterContext";

export default function PeriodPicker() {
  const { user } = useAuth();
  const {
    filters,
    updateFilter,
    academicYears,
    semesters,
    error,
    loading,
    refresh,
  } = useFilters();
  const availableSemesters = semesters.filter(
    (semester) => semester.academic_year_id === filters.academicYear,
  );

  if (loading || error || !semesters.length) {
    return (
      <section aria-label="Periode laporan" className="min-w-0">
        {loading ? (
          <p role="status" className="text-sm text-text-secondary">Memuat periode…</p>
        ) : error ? (
          <div className="space-y-2">
            <p role="alert" className="text-sm text-danger">{error}</p>
            <button type="button" className="btn-secondary" onClick={refresh}>
              Coba lagi
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <p role="status" className="text-sm font-medium text-text-primary">
              {academicYears.length ? "Belum ada semester." : "Belum ada tahun ajaran."}
            </p>
            {user?.role === "management" && (
              <Link to="/administration/master" className="btn-secondary">
                Buka Data Master
              </Link>
            )}
          </div>
        )}
      </section>
    );
  }

  return (
    <section
      aria-label="Periode laporan"
      className="grid min-w-0 gap-3 sm:grid-cols-2"
    >
      <label className="min-w-0 text-sm">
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
      <label className="min-w-0 text-sm">
        Semester
        <select
          className="field disabled:cursor-not-allowed disabled:text-text-secondary"
          disabled={!availableSemesters.length}
          value={filters.semester || ""}
          onChange={(e) => updateFilter("semester", e.target.value)}
        >
          <option value="" disabled>
            Pilih semester
          </option>
          {availableSemesters.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
              {s.locked ? " (terkunci)" : ""}
            </option>
          ))}
        </select>
      </label>
      {!availableSemesters.length && (
        <p role="status" className="text-sm text-text-secondary sm:col-span-2">
          Belum ada semester pada tahun ajaran ini.
        </p>
      )}
    </section>
  );
}
