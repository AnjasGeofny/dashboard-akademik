import { ChartNoAxesColumnIncreasing, Trophy } from "lucide-react";

export default function StudentPageHeader({ monitoring = false, children }) {
  const Icon = monitoring ? ChartNoAxesColumnIncreasing : Trophy;
  return (
    <header className="@container overflow-hidden rounded-2xl border border-border bg-card">
      <div className="grid @[52rem]:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex min-w-0 items-start gap-3 px-4 py-5 sm:items-center sm:gap-4 sm:px-6 sm:py-6">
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
        <div className="flex min-w-0 flex-col justify-center border-t border-border-light bg-primary-50/40 px-4 py-4 sm:px-6 @[52rem]:border-l @[52rem]:border-t-0">
          {children}
        </div>
      </div>
    </header>
  );
}
