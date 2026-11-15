export default function ServerTable({
  rows,
  columns,
  page = 1,
  total = 0,
  limit = 50,
  onPage,
  onSelect,
}) {
  return (
    <div className="space-y-3">
      {!rows.length ? (
        <p className="py-6 text-text-secondary">Belum ada data yang sesuai.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-left text-sm">
            <thead className="bg-bg">
              <tr>
                {columns.map((c) => (
                  <th
                    key={c.key}
                    scope="col"
                    className="px-4 py-3 font-semibold"
                  >
                    {c.label}
                  </th>
                ))}
                {onSelect && (
                  <th scope="col" className="px-4 py-3">
                    Detail
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr
                  key={row.id || row.student_id || i}
                  className="border-t border-border"
                >
                  {columns.map((c) => (
                    <td key={c.key} className="px-4 py-3">
                      {c.render
                        ? c.render(row[c.key], row)
                        : (row[c.key] ?? "Belum tersedia")}
                    </td>
                  ))}
                  {onSelect && (
                    <td className="px-4 py-3">
                      <button
                        className="btn-secondary"
                        onClick={() => onSelect(row)}
                      >
                        Lihat
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {onPage && (
        <nav
          aria-label="Halaman data"
          className="flex flex-wrap items-center gap-3"
        >
          <button
            className="btn-secondary"
            disabled={page === 1}
            onClick={() => onPage(page - 1)}
          >
            Sebelumnya
          </button>
          <span className="text-sm">
            Halaman {page} · {total} catatan
          </span>
          <button
            className="btn-secondary"
            disabled={page * limit >= total}
            onClick={() => onPage(page + 1)}
          >
            Berikutnya
          </button>
        </nav>
      )}
    </div>
  );
}
