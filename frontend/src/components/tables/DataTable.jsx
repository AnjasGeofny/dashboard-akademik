import { useState, useMemo } from "react";
import { ChevronUp, ChevronDown, ChevronsUpDown } from "lucide-react";

export default function DataTable({
  columns,
  data,
  onRowClick,
  emptyMessage = "Tidak ada data",
  page,
  onPage,
  total,
  sort,
  onSort,
}) {
  const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });
  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 10;

  const handleSort = (key) => {
    if (onSort) {
      onSort({
        key,
        direction:
          sort?.key === key && sort.direction === "asc" ? "desc" : "asc",
      });
      return;
    }
    setSortConfig((prev) => {
      if (prev.key === key) {
        return { key, direction: prev.direction === "asc" ? "desc" : "asc" };
      }
      return { key, direction: "asc" };
    });
  };

  const sortedData = useMemo(() => {
    if (onSort || !sortConfig.key) return data;
    return [...data].sort((a, b) => {
      const aVal = a[sortConfig.key];
      const bVal = b[sortConfig.key];
      if (aVal == null) return 1;
      if (bVal == null) return -1;
      if (typeof aVal === "number" && typeof bVal === "number") {
        return sortConfig.direction === "asc" ? aVal - bVal : bVal - aVal;
      }
      const aStr = String(aVal).toLowerCase();
      const bStr = String(bVal).toLowerCase();
      return sortConfig.direction === "asc"
        ? aStr.localeCompare(bStr)
        : bStr.localeCompare(aStr);
    });
  }, [data, sortConfig, onSort]);

  const rowCount = onPage ? total : sortedData.length;
  const totalPages = Math.ceil(rowCount / rowsPerPage);
  const activePage = onPage
    ? page
    : Math.min(currentPage, Math.max(1, totalPages));
  const selectedSort = onSort ? sort : sortConfig;
  const paginatedData = onPage
    ? data
    : sortedData.slice(
        (activePage - 1) * rowsPerPage,
        activePage * rowsPerPage,
      );

  const SortIcon = ({ colKey }) => {
    if (selectedSort.key !== colKey)
      return <ChevronsUpDown size={12} className="text-text-muted" />;
    return selectedSort.direction === "asc" ? (
      <ChevronUp size={12} className="text-primary" />
    ) : (
      <ChevronDown size={12} className="text-primary" />
    );
  };

  if (!data || data.length === 0) {
    return (
      <div className="bg-card rounded-lg border border-border p-8 text-center text-text-muted text-sm">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="min-w-0 bg-card rounded-lg border border-border overflow-hidden">
      <div
        className="overflow-x-auto"
        tabIndex={0}
        role="region"
        aria-label="Tabel data, geser untuk melihat seluruh kolom"
      >
        <table className="data-table">
          <thead>
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  aria-sort={
                    col.sortable === false
                      ? undefined
                      : selectedSort.key === col.key
                        ? selectedSort.direction === "asc"
                          ? "ascending"
                          : "descending"
                        : "none"
                  }
                  className={col.sortable === false ? "cursor-default" : ""}
                >
                  <div className="flex items-center gap-1.5">
                    {col.sortable === false ? (
                      col.label
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSort(col.key)}
                        className="-mx-2 inline-flex min-h-11 items-center gap-1.5 px-2"
                      >
                        {col.label}
                        <SortIcon colKey={col.key} />
                      </button>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {paginatedData.map((row, i) => (
              <tr
                key={row.id || row.student_id || i}
                onClick={() => onRowClick && onRowClick(row)}
                tabIndex={onRowClick ? 0 : undefined}
                onKeyDown={
                  onRowClick
                    ? (e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          onRowClick(row);
                        }
                      }
                    : undefined
                }
                className={onRowClick ? "cursor-pointer" : ""}
              >
                {columns.map((col) => (
                  <td key={col.key}>
                    {col.render ? col.render(row[col.key], row) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-border-light text-sm">
          <span className="text-text-muted text-xs">
            Menampilkan {(activePage - 1) * rowsPerPage + 1}-
            {Math.min(activePage * rowsPerPage, rowCount)} dari {rowCount}
          </span>
          <div className="flex max-w-full flex-wrap gap-1">
            {Array.from({ length: totalPages }, (_, i) => (
              <button
                key={i}
                onClick={() => (onPage || setCurrentPage)(i + 1)}
                aria-label={`Halaman ${i + 1}`}
                aria-current={activePage === i + 1 ? "page" : undefined}
                className={`inline-flex h-11 min-w-11 items-center justify-center rounded px-3 text-xs font-medium transition-colors ${
                  activePage === i + 1
                    ? "bg-primary text-white"
                    : "text-text-secondary hover:bg-primary-50"
                }`}
              >
                {i + 1}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
