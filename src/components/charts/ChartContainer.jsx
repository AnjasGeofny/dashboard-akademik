import { BarChart3 } from 'lucide-react';

export default function ChartContainer({ title, subtitle, children, isEmpty, height = 300 }) {
  return (
    <div className="h-full min-w-0 bg-card rounded-2xl border border-border p-4 sm:p-6 shadow-sm shadow-primary/[0.03]">
      <div className="mb-5 border-b border-border-light pb-4">
        <h3 className="text-sm font-bold text-text-primary">{title}</h3>
        {subtitle && (
          <p className="text-xs text-text-secondary mt-1">{subtitle}</p>
        )}
      </div>
      {isEmpty ? (
        <div
          className="flex flex-col items-center justify-center text-text-muted"
          style={{ height }}
        >
          <BarChart3 size={44} strokeWidth={1.2} className="mb-3 opacity-25" />
          <p className="text-sm font-medium">Tidak ada data untuk ditampilkan</p>
        </div>
      ) : (
        <div className="chart-wrapper" style={{ height }}>
          {children}
        </div>
      )}
    </div>
  );
}
