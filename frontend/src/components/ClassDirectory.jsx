import { useState } from "react";
import { Check, ChevronRight, DoorOpen, LayoutGrid, Search, Users } from "lucide-react";
import { getClassGroups } from "../utils/classGroups";

export default function ClassDirectory({ classes, onSelect }) {
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState("all");
  const term = query.trim().toLocaleLowerCase("id");
  const groups = getClassGroups(classes).filter((group) => group.classes.length);
  const choices = [
    { level: "all", title: "Semua kelas", count: classes.length },
    ...groups.map((group) => ({
      level: group.level,
      title: group.level === "other" ? "Kelas lainnya" : `Kelas ${group.label}`,
      count: group.classes.length,
    })),
  ];
  const selected = choices.find((choice) => choice.level === level) || choices[0];
  const visible = groups.filter((group) => selected.level === "all" || group.level === selected.level)
    .flatMap((group) => group.classes)
    .filter((item) => item.label.toLocaleLowerCase("id").includes(term));

  return (
    <section aria-label="Pilih kelas" className="motion-panel space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-primary">Pilih kelas</h2>
          <p className="mt-1 text-sm text-text-secondary">{classes.length} kelas pada semester ini</p>
        </div>
        {classes.length > 0 && (
          <label className="relative w-full sm:w-64">
            <span className="sr-only">Cari nama kelas</span>
            <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
            <input type="search" value={query} onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari nama kelas" className="field mt-0 pl-9" />
          </label>
        )}
      </header>
      {classes.length > 0 && (
        <div role="group" aria-label="Filter kelas" className="grid grid-cols-2 gap-2 sm:gap-3 lg:flex">
          {choices.map((choice) => {
            const active = selected.level === choice.level;
            return (
              <button key={choice.level} type="button" aria-pressed={active} onClick={() => setLevel(choice.level)}
                className={`relative flex min-w-0 flex-1 flex-col items-start gap-3 overflow-hidden rounded-xl border p-4 text-left transition-colors ${active ? "border-primary bg-primary text-white" : "border-border bg-card text-primary hover:border-primary-100 hover:bg-primary-50"}`}>
                <span className="flex w-full items-center justify-between gap-1 text-sm font-semibold">
                  {choice.title}{active && <Check size={16} aria-hidden="true" className="text-accent" />}
                </span>
                <span className="flex items-baseline gap-1.5">
                  <strong className="text-2xl font-semibold leading-none tabular-nums">{choice.count}</strong>
                  <span className={`text-xs ${active ? "text-primary-100" : "text-text-secondary"}`}>kelas</span>
                </span>
                {active && <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 bg-accent" />}
              </button>
            );
          })}
        </div>
      )}
      {visible.length ? (
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="flex items-center gap-2 border-b border-border-light px-4 py-3.5 text-primary">
            <LayoutGrid size={16} aria-hidden="true" />
            <h3 className="text-sm font-semibold">{selected.level === "all" ? "Daftar kelas" : selected.title}</h3>
          </div>
          <ul className="grid gap-px bg-border-light sm:grid-cols-2 xl:grid-cols-3">
            {visible.map((item) => (
              <li key={item.class_id} className="min-w-0 bg-card">
                <button type="button" onClick={() => onSelect(item)}
                  className="group flex min-h-20 w-full items-center gap-3 px-4 py-3 text-left hover:bg-primary-50/50 focus-visible:-outline-offset-4">
                  <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary-50 text-primary"><DoorOpen size={19} aria-hidden="true" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block break-words font-semibold text-primary">{item.label}</span>
                    <span className="mt-1 flex items-center gap-1.5 text-xs text-text-secondary"><Users size={13} aria-hidden="true" />{item.total} siswa</span>
                  </span>
                  <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-text-muted group-hover:text-primary" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div role="status" className="rounded-xl border border-border bg-card px-5 py-6 text-sm text-text-secondary">
          {classes.length ? "Tidak ada kelas yang cocok dengan pencarian." : "Belum ada kelas pada semester ini."}
          {classes.length > 0 && <button type="button" className="btn-secondary mt-3 block" onClick={() => setQuery("")}>Hapus pencarian</button>}
        </div>
      )}
    </section>
  );
}
