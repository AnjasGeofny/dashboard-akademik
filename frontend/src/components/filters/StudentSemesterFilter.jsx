import { useId } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { useFilters } from '../../context/FilterContext';

export default function StudentSemesterFilter({ semesterId, history }) {
  const id = useId();
  const { updateFilter } = useFilters();
  const selectedIndex = history.findIndex((entry) => entry.semesterId === semesterId);
  const previous = history[selectedIndex - 1];
  const next = selectedIndex >= 0 ? history[selectedIndex + 1] : null;

  return (
    <section aria-label="Periode monitoring" className="@container rounded-xl border border-border bg-card">
      <div className="grid gap-5 p-4 sm:p-6 @[48rem]:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] @[48rem]:items-center @[48rem]:gap-8">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary">
            <CalendarDays size={20} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-text-primary">Periode monitoring</h3>
            <p className="mt-1 text-xs leading-relaxed text-text-secondary">Lihat nilai dan kehadiran pada semester pilihan.</p>
          </div>
        </div>
        <div className="min-w-0 border-t border-border pt-4 @[48rem]:border-t-0 @[48rem]:border-l @[48rem]:pt-0 @[48rem]:pl-8">
          <label htmlFor={id} className="text-xs font-medium text-text-secondary">Semester</label>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button
              type="button"
              aria-label="Semester sebelumnya"
              disabled={!previous}
              onClick={() => previous && updateFilter('semester', previous.semesterId)}
              className="col-start-1 row-start-2 flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-border px-2 text-xs font-medium text-primary transition-colors enabled:hover:bg-primary-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:text-text-muted disabled:opacity-40"
            >
              <ChevronLeft size={18} aria-hidden="true" />
              Sebelumnya
            </button>
            <select
              id={id}
              value={semesterId}
              onChange={(event) => updateFilter('semester', event.target.value)}
              disabled={!history.length}
              className="col-span-2 col-start-1 row-start-1 min-h-11 w-full min-w-0 rounded-lg border border-border bg-bg px-3 py-2 text-sm font-medium text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50"
            >
              {!history.length && <option value="">Belum ada semester</option>}
              {history.map((entry) => (
                <option key={entry.semesterId} value={entry.semesterId}>
                  {entry.className ? `Kelas ${entry.className} · ${entry.label}` : entry.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              aria-label="Semester berikutnya"
              disabled={!next}
              onClick={() => next && updateFilter('semester', next.semesterId)}
              className="col-start-2 row-start-2 flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-border px-2 text-xs font-medium text-primary transition-colors enabled:hover:bg-primary-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:text-text-muted disabled:opacity-40"
            >
              Berikutnya
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
