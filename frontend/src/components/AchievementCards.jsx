import { Medal, Eye, FileText, Pencil, Trash, Users } from "lucide-react";
import { optionLabels } from "./RecordForm";
export default function AchievementCards({
  rows,
  extracurricular,
  canManage,
  onEdit,
  onRemove,
  onOpen,
}) {
  if (!rows.length)
    return (
      <div className="rounded-xl border border-dashed border-border bg-card p-8 text-center text-text-secondary">
        <Users size={25} className="mx-auto mb-3" />
        <p className="text-sm">
          Belum ada{" "}
          {extracurricular ? "ekstrakurikuler" : "prestasi pada kategori ini"}{" "}
          yang tercatat untuk siswa ini.
        </p>
      </div>
    );
  if (extracurricular)
    return (
      <ul className="divide-y divide-border rounded-xl border border-border bg-card">
        {rows.map((row) => (
          <li
            key={row.id}
            className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0">
              <h3 className="break-words text-sm font-semibold text-text-primary">
                {row.name}
              </h3>
              <dl className="mt-2 flex flex-wrap gap-x-6 gap-y-2 text-xs">
                <div>
                  <dt className="text-text-secondary">Tahun ajaran</dt>
                  <dd className="mt-1 text-text-primary">
                    {row.academic_year}
                  </dd>
                </div>
                <div>
                  <dt className="text-text-secondary">Peran</dt>
                  <dd className="mt-1 text-text-primary">{row.role}</dd>
                </div>
              </dl>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-primary-50 px-3 py-2 text-xs font-medium text-primary">
                {row.status}
              </span>
              {canManage && (
                <>
                  <button
                    className="btn-secondary gap-2 text-xs"
                    onClick={() => onEdit(row)}
                  >
                    <Pencil size={14} />
                    Ubah
                  </button>
                  <button
                    className="btn-secondary gap-2 text-xs"
                    onClick={() => onRemove(row)}
                  >
                    <Trash size={14} />
                    Hapus
                  </button>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
    );
  return (
    <ul className="grid gap-4 xl:grid-cols-2">
      {rows.map((row) => (
        <li
          key={row.id}
          className="flex gap-4 rounded-xl border border-border bg-card p-5"
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gold-100 text-amber-800">
            <Medal size={22} />
          </div>
          <div className="min-w-0 flex-1 space-y-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-gold-100 bg-gold-50 text-amber-800 px-2.5 py-0.5 text-[11px] font-semibold">
                  {row.rank}
                </span>
                <span className="rounded-full bg-bg px-2.5 py-0.5 text-[11px] font-medium text-text-secondary">
                  Tingkat {row.level}
                </span>
              </div>
              <h3 className="mt-2 break-words font-semibold leading-snug text-text-primary">
                {row.title}
              </h3>
              <p className="mt-1 text-xs text-text-secondary">
                {optionLabels[row.category] || row.category} ·{" "}
                {row.organizer || "Penyelenggara tidak dicantumkan"} ·{" "}
                {new Date(
                  `${row.date.slice(0, 10)}T00:00:00`,
                ).toLocaleDateString("id-ID")}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {row.file_id || row.drive_url ? (
                <button
                  className="btn-secondary gap-2 bg-primary-50 text-xs"
                  onClick={() => onOpen(row)}
                >
                  <Eye size={15} />
                  Lihat sertifikat
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs text-text-muted">
                  <FileText size={14} />
                  Sertifikat belum diunggah
                </span>
              )}
              {canManage && (
                <>
                  <button
                    className="btn-secondary gap-2 text-xs"
                    onClick={() => onEdit(row)}
                  >
                    <Pencil size={14} />
                    Ubah
                  </button>
                  <button
                    className="btn-secondary gap-2 text-xs"
                    onClick={() => onRemove(row)}
                  >
                    <Trash size={14} />
                    Hapus
                  </button>
                </>
              )}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
