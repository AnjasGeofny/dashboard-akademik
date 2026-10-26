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
    <section aria-label="Periode monitoring" className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex flex-col gap-5 p-4 sm:p-5 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex items-start gap-3">
          <CalendarDays size={20} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
          <div>
            <h3 className="text-sm font-semibold text-text-primary">Periode monitoring</h3>
            <p className="mt-1 text-xs leading-relaxed text-text-secondary">Lihat nilai dan kehadiran pada semester pilihan.</p>
          </div>
        </div>
        <div className="flex w-full flex-col gap-1.5 xl:max-w-lg">
          <label htmlFor={id} className="text-xs font-medium text-text-secondary">Semester</label>
          <div className="grid grid-cols-[44px_minmax(0,1fr)_44px] items-center gap-2">
            <button
              type="button"
              aria-label="Semester sebelumnya"
              disabled={!previous}
              onClick={() => previous && updateFilter('semester', previous.semesterId)}
              className="col-start-1 row-start-2 flex h-11 w-11 items-center justify-center rounded-lg border border-border text-primary transition-colors hover:bg-primary-50 disabled:cursor-not-allowed disabled:text-text-muted disabled:opacity-40 sm:row-start-1"
            >
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
            <select
              id={id}
              value={semesterId}
              onChange={(event) => updateFilter('semester', event.target.value)}
              className="col-span-3 col-start-1 row-start-1 h-11 w-full min-w-0 rounded-lg border border-primary-100 bg-primary-50 px-3 text-xs font-medium text-primary sm:col-span-1 sm:col-start-2 sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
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
              className="col-start-3 row-start-2 flex h-11 w-11 items-center justify-center rounded-lg border border-border text-primary transition-colors hover:bg-primary-50 disabled:cursor-not-allowed disabled:text-text-muted disabled:opacity-40 sm:row-start-1"
            >
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
