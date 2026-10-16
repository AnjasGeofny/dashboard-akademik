import { createContext, useContext, useState } from 'react';
import { currentSemester, currentAcademicYear } from '../data/academicYears';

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
      // Reset dependent filters
      if (key === 'gradeLevel') {
        next.classId = null;
      }
      if (key === 'academicYear') {
        // Update semester to first semester of new year
        if (value === 'ay-2024') next.semester = 'sem-2024-1';
        else if (value === 'ay-2025') next.semester = 'sem-2025-1';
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
