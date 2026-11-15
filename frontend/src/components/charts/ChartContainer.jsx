import { BarChart3 } from 'lucide-react';

export default function ChartContainer({ title, subtitle, controls, children, isEmpty, height = 300 }) {
  return (
    <section className="h-full min-w-0 bg-card rounded-lg border border-border p-4 sm:p-6" aria-label={title}>
      <div className="mb-5">
        <h3 className="text-sm font-semibold text-text-primary">{title}</h3>
        {subtitle && (
          <p className="text-xs text-text-secondary mt-1">{subtitle}</p>
        )}
      </div>
      {controls && <div className="mb-4 min-w-0">{controls}</div>}
      {isEmpty ? (
        <div
          className="flex flex-col items-center justify-center text-text-muted"
          style={{ height }}
        >
          <BarChart3 size={44} strokeWidth={1.2} className="mb-3 opacity-25" />
          <p className="text-sm font-medium">Belum ada data untuk pilihan ini</p>
          <p className="mt-1 text-xs">Coba pilih periode atau kelas lain.</p>
        </div>
      ) : (
        <div className="chart-wrapper" style={{ height }}>
          {children}
        </div>
      )}
    </section>
  );
}
