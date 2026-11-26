import { ChevronLeft, ChevronRight } from "lucide-react";

export default function AdministrationTable({
  title,
  rows,
  columns,
  page,
  limit,
  total,
  onPage,
  actions,
}) {
  const offset = (page - 1) * limit;
  const pages = Math.max(1, Math.ceil(total / limit));
  const first = Math.max(1, Math.min(page - 1, pages - 2));
  const visiblePages = Array.from(
    { length: Math.min(3, pages) },
    (_, i) => first + i,
  );

  return (
    <div className="min-w-0 overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      <div
        className="overflow-x-auto"
        role="region"
        aria-label={title}
        tabIndex={0}
      >
        <table className="admin-table">
          <caption className="sr-only">{title}</caption>
          <thead>
            <tr>
              <th scope="col">No.</th>
              {columns.map((column) => (
                <th key={column.key} scope="col">
                  {column.label}
                </th>
              ))}
              <th scope="col" className="text-right">
                Tindakan
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={row.id}>
                <td className="w-12 text-text-muted tabular-nums">
                  {offset + i + 1}
                </td>
                {columns.map(({ key, render, identity }) => {
                  const value = row[key];
                  return (
                    <td key={key}>
                      {identity ? (
                        <div className="flex items-center gap-3">
                          <span
                            aria-hidden="true"
                            className="grid size-8 shrink-0 place-items-center rounded-full bg-primary-50 text-sm font-semibold text-primary"
                          >
                            {value?.trim().charAt(0).toLocaleUpperCase("id-ID")}
                          </span>
                          <span className="font-semibold text-text-primary">
                            {value}
                          </span>
                        </div>
                      ) : render ? (
                        render(value, row)
                      ) : (
                        value || "Belum tersedia"
                      )}
                    </td>
                  );
                })}
                <td>
                  <div className="flex justify-end gap-1">{actions(row)}</div>
                </td>
              </tr>
            ))}
            {!rows.length && (
              <tr>
                <td colSpan={columns.length + 2} className="h-24 text-center">
                  Belum ada data yang sesuai.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <footer className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-border px-4 py-2.5 text-xs text-text-secondary">
        <span>
          {total
            ? `Menampilkan ${offset + 1}–${offset + rows.length} dari ${total} catatan`
            : "0 catatan"}
        </span>
        {pages > 1 && (
          <nav aria-label="Halaman data" className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Halaman sebelumnya"
              disabled={page <= 1}
              onClick={() => onPage(page - 1)}
              className="admin-page"
            >
              <ChevronLeft size={16} />
            </button>
            {visiblePages.map((n) => (
              <button
                type="button"
                key={n}
                aria-label={`Halaman ${n}`}
                aria-current={page === n ? "page" : undefined}
                onClick={() => onPage(n)}
                className="admin-page"
              >
                {n}
              </button>
            ))}
            <button
              type="button"
              aria-label="Halaman berikutnya"
              disabled={page >= pages}
              onClick={() => onPage(page + 1)}
              className="admin-page"
            >
              <ChevronRight size={16} />
            </button>
          </nav>
        )}
      </footer>
    </div>
  );
}
