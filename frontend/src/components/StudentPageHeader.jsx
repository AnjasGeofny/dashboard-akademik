import { ChartNoAxesColumnIncreasing, Trophy } from "lucide-react";

export default function StudentPageHeader({ monitoring = false, children }) {
  const Icon = monitoring ? ChartNoAxesColumnIncreasing : Trophy;
  return (
    <header className="overflow-hidden rounded-2xl border border-border bg-card xl:flex xl:items-stretch">
      <div className="flex min-w-0 flex-1 items-start gap-3 px-4 py-5 sm:items-center sm:gap-4 sm:px-6 sm:py-6">
        <span aria-hidden="true" className={`grid size-11 shrink-0 place-items-center rounded-xl sm:size-14 ${monitoring ? "bg-primary-50 text-primary" : "bg-gold-100 text-primary"}`}>
          <Icon size={25} strokeWidth={1.75} />
        </span>
        <div className="min-w-0">
          <h1 className="text-xl font-semibold tracking-tight text-primary sm:text-2xl">
            {monitoring ? "Monitoring siswa" : "Prestasi siswa"}
          </h1>
          <p className="mt-1 max-w-xl text-sm leading-relaxed text-text-secondary">
            {monitoring
              ? "Pantau nilai, kehadiran, dan status siswa per kelas."
              : "Telusuri prestasi akademik, non-akademik, dan kegiatan ekstrakurikuler siswa, termasuk kegiatan keagamaan."}
          </p>
        </div>
      </div>
      <div className="grid items-center border-t border-border-light bg-primary-50/40 px-4 py-3 sm:px-6 xl:border-l xl:border-t-0">
        {children}
      </div>
    </header>
  );
}
