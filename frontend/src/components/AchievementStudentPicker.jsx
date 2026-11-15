import { useState } from "react";
import { ArrowLeft, Search, ChevronRight } from "lucide-react";
import { useFilters } from "../context/FilterContext";
import useApi from "../hooks/useApi";
import ApiState from "./ApiState";
import ClassPicker from "./ClassPicker";
import StudentAvatar from "./cards/StudentAvatar";
import RecordPagination from "./RecordPagination";
import PeriodPicker from "./PeriodPicker";
export default function AchievementStudentPicker({
  onSelect,
  selectedClass,
  onClass,
}) {
  const { filters } = useFilters();
  return (
    <div className="space-y-5">
      <PeriodPicker compact />
      <PickerContent
        key={`${filters.semester}:${selectedClass?.class_id}`}
        onSelect={onSelect}
        selectedClass={
          selectedClass?.semester === filters.semester ? selectedClass : null
        }
        onClass={onClass}
      />
    </div>
  );
}
function PickerContent({ onSelect, selectedClass, onClass }) {
  const { filters } = useFilters(),
    [search, setSearch] = useState(""),
    [page, setPage] = useState(1);
  const classes = useApi(
    filters.semester
      ? `/analytics/overview?semester_id=${filters.semester}`
      : null,
  );
  const students = useApi(
    selectedClass
      ? `/analytics/students?semester_id=${filters.semester}&class_id=${selectedClass.class_id}&search=${encodeURIComponent(search)}&page=${page}&limit=12`
      : null,
  );
  if (!filters.semester) return null;
  if (!selectedClass)
    return (
      <ApiState {...classes} retry={classes.reload}>
        {classes.data && (
          <ClassPicker
            grouped
            classes={classes.data.classes}
            onSelect={(c) => onClass({ ...c, semester: filters.semester })}
          />
        )}
      </ApiState>
    );
  return (
    <section
      aria-label="Cari siswa"
      className="space-y-4 rounded-xl border border-border bg-card p-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="flex-1 min-w-0 text-xs font-medium text-text-secondary">
          Cari siswa
          <div className="relative mt-1">
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
            />
            <input
              type="search"
              className="field pl-9 bg-bg"
              placeholder="Nama atau NIS siswa"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
        </label>
        <div className="flex min-h-11 items-center rounded-lg border border-border bg-bg px-4 text-xs font-semibold text-text-primary">
          Kelas {selectedClass.label}
        </div>
        <button
          className="btn-secondary gap-2 self-end"
          onClick={() => onClass(null)}
        >
          <ArrowLeft size={15} /> Ganti kelas
        </button>
      </div>
      <ApiState {...students} retry={students.reload}>
        {students.data && (
          <>
            <p className="text-xs text-text-secondary">
              {students.data.total} siswa
            </p>
            {!students.data.data.length && (
              <p className="p-6 text-sm text-text-secondary">
                Tidak ada siswa yang cocok dengan pencarian.
              </p>
            )}
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {students.data.data.map((s) => (
                <li key={s.student_id}>
                  <button
                    type="button"
                    onClick={() => onSelect({ ...s, id: s.student_id })}
                    className="flex min-h-11 w-full items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 text-left hover:border-primary-100 hover:bg-primary-50/50 transition-colors"
                  >
                    <StudentAvatar student={s} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-text-primary">
                        {s.name}
                      </span>
                      <span className="block text-xs text-text-secondary">
                        NIS: {s.nis} · {s.class_name}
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
              total={students.data.total}
              onPage={setPage}
            />
          </>
        )}
      </ApiState>
    </section>
  );
}
