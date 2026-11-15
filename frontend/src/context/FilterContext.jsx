import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import { allPages } from "../services/api";
const FilterContext = createContext(null);
export function FilterProvider({ children }) {
  const [academicYears, setYears] = useState([]),
    [semesters, setSemesters] = useState([]),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true),
    [revision, setRevision] = useState(0);
  const [filters, setFilters] = useState({
    academicYear: null,
    semester: null,
    gradeLevel: null,
    classId: null,
    subjectId: null,
  });
  useEffect(() => {
    const c = new AbortController();
    Promise.all([
      allPages("/academic-years", c.signal),
      allPages("/semesters", c.signal),
    ])
      .then(([years, periods]) => {
        if (c.signal.aborted) return;
        const sorted = periods.sort((a, b) =>
          b.starts_on.localeCompare(a.starts_on),
        );
        setYears(years);
        setSemesters(sorted);
        setFilters((prev) =>
          sorted.some((s) => s.id === prev.semester)
            ? prev
            : {
                ...prev,
                academicYear:
                  sorted[0]?.academic_year_id || years[0]?.id || null,
                semester: sorted[0]?.id || null,
              },
        );
      })
      .catch((e) => {
        if (e.name !== "AbortError") setError(e.message);
      })
      .finally(() => {
        if (!c.signal.aborted) setLoading(false);
      });
    return () => c.abort();
  }, [revision]);
  const refresh = useCallback(() => {
    setLoading(true);
    setError("");
    setRevision((n) => n + 1);
  }, []);
  const updateFilter = (key, value) =>
    setFilters((prev) => {
      const next = { ...prev, [key]: value };
      if (key === "academicYear") {
        next.semester =
          semesters.find((s) => s.academic_year_id === value)?.id || null;
        next.classId = null;
      }
      if (key === "semester") {
        next.academicYear =
          semesters.find((s) => s.id === value)?.academic_year_id ||
          prev.academicYear;
        next.classId = null;
      }
      return next;
    });
  return (
    <FilterContext.Provider
      value={{
        filters,
        updateFilter,
        academicYears,
        semesters,
        error,
        loading,
        refresh,
      }}
    >
      {children}
    </FilterContext.Provider>
  );
}
export function useFilters() {
  const value = useContext(FilterContext);
  if (!value)
    throw new Error("useFilters harus digunakan dalam FilterProvider");
  return value;
}
