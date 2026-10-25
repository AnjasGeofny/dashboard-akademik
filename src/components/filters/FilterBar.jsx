import FilterSelect from './FilterSelect';
import { useFilters } from '../../context/FilterContext';
import { academicYears, semesters } from '../../data/academicYears';
import { classes, gradeLevels } from '../../data/classes';
import { subjects } from '../../data/subjects';
import { RotateCcw } from 'lucide-react';

export default function FilterBar({ showSubject = false, showClass = true, showGradeLevel = true }) {
  const { filters, updateFilter, resetFilters } = useFilters();

  const filteredSemesters = semesters.filter(
    (s) => s.academic_year_id === filters.academicYear
  );

  const filteredClasses = filters.gradeLevel
    ? classes.filter((c) => c.grade_level === Number(filters.gradeLevel))
    : classes;

  return (
    <section aria-label="Filter laporan" className="border-y border-border py-4">
      <div className="flex flex-wrap items-end gap-3">
        <FilterSelect
          label="Tahun Ajaran"
          value={filters.academicYear}
          options={academicYears.map((ay) => ({ value: ay.id, label: ay.name }))}
          onChange={(v) => updateFilter('academicYear', v)}
          allLabel="Semua"
        />
        <FilterSelect
          label="Semester"
          value={filters.semester}
          options={filteredSemesters.map((s) => ({ value: s.id, label: s.name }))}
          onChange={(v) => updateFilter('semester', v)}
          allLabel="Semua"
        />
        {showGradeLevel && (
          <FilterSelect
            label="Tingkat"
            value={filters.gradeLevel}
            options={gradeLevels.map((g) => ({ value: g.value, label: g.label }))}
            onChange={(v) => updateFilter('gradeLevel', v ? Number(v) : null)}
            allLabel="Semua Tingkat"
          />
        )}
        {showClass && (
          <FilterSelect
            label="Kelas"
            value={filters.classId}
            options={filteredClasses.map((c) => ({ value: c.id, label: c.name }))}
            onChange={(v) => updateFilter('classId', v)}
            allLabel="Semua Kelas"
          />
        )}
        {showSubject && (
          <FilterSelect
            label="Mata Pelajaran"
            value={filters.subjectId}
            options={subjects.map((s) => ({ value: s.id, label: s.name }))}
            onChange={(v) => updateFilter('subjectId', v)}
            allLabel="Semua Mapel"
          />
        )}
        <button
          onClick={resetFilters}
          className="inline-flex h-11 items-center gap-1.5 rounded-lg px-4 text-xs font-medium text-text-secondary
                     hover:text-primary hover:bg-primary-50 transition-colors mb-0.5"
          title="Reset Filter"
        >
          <RotateCcw size={13} />
          Atur ulang
        </button>
      </div>
    </section>
  );
}
