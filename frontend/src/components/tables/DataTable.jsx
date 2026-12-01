import { useState, useMemo } from "react";
import { ChevronUp, ChevronDown, ChevronsUpDown, ChevronLeft, ChevronRight } from "lucide-react";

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
  const firstVisible = Math.max(1, Math.min(activePage - 1, totalPages - 2));
  const visiblePages = Array.from({ length: Math.min(3, totalPages) }, (_, i) => firstVisible + i);
  const goToPage = onPage || setCurrentPage;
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
        <div className="flex flex-col items-start gap-2 border-t border-border-light px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-text-muted text-xs">
            Menampilkan {(activePage - 1) * rowsPerPage + 1}-
            {Math.min(activePage * rowsPerPage, rowCount)} dari {rowCount}
          </span>
          <nav aria-label="Navigasi halaman tabel" className="flex items-center gap-1 text-xs text-primary">
            <button type="button" aria-label="Halaman sebelumnya" className="btn-secondary w-11 px-0 disabled:opacity-40" disabled={activePage <= 1} onClick={() => goToPage(activePage - 1)}>
              <ChevronLeft size={16} aria-hidden="true" />
            </button>
            {firstVisible > 1 && <span aria-hidden="true" className="text-text-muted">…</span>}
            {visiblePages.map((number) => (
              <button
                key={number}
                type="button"
                aria-label={`Halaman ${number} dari ${totalPages}`}
                aria-current={activePage === number ? "page" : undefined}
                onClick={() => goToPage(number)}
                className="inline-flex h-11 min-w-9 items-center justify-center rounded-lg px-2 font-medium hover:bg-primary-50 aria-[current=page]:bg-primary aria-[current=page]:text-white"
              >
                {number}
              </button>
            ))}
            {firstVisible + visiblePages.length - 1 < totalPages && <span aria-hidden="true" className="text-text-muted">…</span>}
            <button type="button" aria-label="Halaman berikutnya" className="btn-secondary w-11 px-0 disabled:opacity-40" disabled={activePage >= totalPages} onClick={() => goToPage(activePage + 1)}>
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </nav>
        </div>
      )}
    </div>
  );
}
