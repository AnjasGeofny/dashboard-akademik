export default function RecordPagination({ page, total, limit = 12, onPage }) {
  const pages = Math.ceil(total / limit);
  if (pages <= 1) return null;
  return (
    <nav
      aria-label="Halaman data"
      className="flex flex-wrap items-center justify-between gap-3 text-xs"
    >
      <button
        type="button"
        className="btn-secondary"
        disabled={page === 1}
        onClick={() => onPage(page - 1)}
      >
        Sebelumnya
      </button>
      <span>
        Halaman {page} dari {pages} · {total} catatan
      </span>
      <button
        type="button"
        className="btn-secondary"
        disabled={page >= pages}
        onClick={() => onPage(page + 1)}
      >
        Berikutnya
      </button>
    </nav>
  );
}
