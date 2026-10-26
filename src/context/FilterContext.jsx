import { createContext, useContext, useState } from 'react';
import { currentSemester, currentAcademicYear, semesters } from '../data/academicYears';

const FilterContext = createContext(null);

export function FilterProvider({ children }) {
  const [filters, setFilters] = useState({
    academicYear: currentAcademicYear,
    semester: currentSemester,
    gradeLevel: null,
    classId: null,
    subjectId: null,
  });

  const updateFilter = (key, value) => {
    setFilters((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'semester' && value) {
        const semester = semesters.find((entry) => entry.id === value);
        if (semester) {
          next.academicYear = semester.academic_year_id;
          if (next.academicYear !== prev.academicYear) {
            next.gradeLevel = null;
            next.classId = null;
          }
        }
      }
      // Reset dependent filters
      if (key === 'gradeLevel') {
        next.classId = null;
      }
      if (key === 'academicYear') {
        next.semester = semesters.find((entry) => entry.academic_year_id === value)?.id ?? null;
        next.gradeLevel = null;
        next.classId = null;
      }
      return next;
    });
  };

  const resetFilters = () => {
    setFilters({
      academicYear: currentAcademicYear,
      semester: currentSemester,
      gradeLevel: null,
      classId: null,
      subjectId: null,
    });
  };

  return (
    <FilterContext.Provider value={{ filters, updateFilter, resetFilters }}>
      {children}
    </FilterContext.Provider>
  );
}

export function useFilters() {
  const context = useContext(FilterContext);
  if (!context) {
    throw new Error('useFilters must be used within a FilterProvider');
  }
  return context;
}
