import { useId } from "react";
import { Users, ChevronRight } from "lucide-react";
import { getClassGroups } from "../utils/classGroups";
export default function ClassPicker({ classes, onSelect, grouped = false }) {
  const id = useId();
  if (grouped)
    return (
      <section aria-label="Pilih kelas" className="space-y-5">
        <div>
          <h2 className="text-sm font-semibold text-text-primary">
            Pilih Kelas
          </h2>
          <p className="mt-1 text-xs text-text-secondary">
            Temukan kelas berdasarkan tingkat, lalu pilih siswa yang ingin
            dilihat.
          </p>
        </div>
        <div className="space-y-4">
          {getClassGroups(classes).map((group) => (
            <section
              key={group.level}
              aria-labelledby={`${id}-${group.level}`}
              className="overflow-hidden rounded-xl border border-border bg-card"
            >
              <div className="flex items-center gap-3 border-b border-border-light px-4 py-4 sm:px-5">
                <span
                  aria-hidden="true"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary text-sm font-semibold text-white"
                >
                  {group.label}
                </span>
                <div>
                  <h3
                    id={`${id}-${group.level}`}
                    className="text-sm font-semibold text-text-primary"
                  >
                    {group.level === "other"
                      ? "Tingkat belum ditentukan"
                      : `Kelas ${group.label}`}
                  </h3>
                  <p className="mt-0.5 text-xs text-text-secondary">
                    {group.classes.length} kelas tersedia
                  </p>
                </div>
              </div>
              {group.classes.length ? (
                <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-3">
                  {group.classes.map((c) => (
                    <button
                      key={c.class_id}
                      type="button"
                      onClick={() => onSelect(c)}
                      className="group flex min-w-0 flex-col rounded-xl border border-border bg-bg p-4 text-left transition-colors hover:border-primary-light hover:bg-primary-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      <span className="mb-3 flex w-full items-center justify-between gap-3">
                        <span className="break-words text-base font-semibold text-primary">
                          {c.label}
                        </span>
                        <ChevronRight
                          size={18}
                          aria-hidden="true"
                          className="shrink-0 text-text-muted group-hover:text-primary"
                        />
                      </span>
                      <span className="flex items-center gap-2 text-xs text-text-secondary">
                        <Users size={15} aria-hidden="true" />
                        {c.total} siswa
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="px-5 py-6 text-xs text-text-muted">
                  Belum ada kelas tingkat {group.label} pada periode ini.
                </p>
              )}
            </section>
          ))}
        </div>
      </section>
    );
  return (
    <section
      aria-label="Pilih kelas"
      className="space-y-4 rounded-xl border border-border bg-card p-5"
    >
      <div className="flex items-center gap-2">
        <Users size={16} className="text-primary" />
        <h2 className="text-sm font-semibold">Pilih Kelas</h2>
      </div>
      {!classes.length && (
        <p className="text-sm text-text-secondary">
          Belum ada kelas pada periode ini.
        </p>
      )}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {classes.map((c) => (
          <button
            key={c.class_id}
            type="button"
            onClick={() => onSelect(c)}
            className="flex min-h-11 flex-col items-start rounded-xl border border-border bg-bg p-4 text-left hover:border-primary-light hover:bg-primary-50/50 transition-colors"
          >
            <span className="text-sm font-bold text-text-primary">
              Kelas {c.label}
            </span>
            <span className="mt-1 text-xs text-text-secondary">
              {c.total} siswa
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
