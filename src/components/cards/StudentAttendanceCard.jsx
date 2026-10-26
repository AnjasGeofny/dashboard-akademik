import { useMemo } from 'react';
import ChartContainer from '../charts/ChartContainer';
import DonutChart from '../charts/DonutChart';

export default function StudentAttendanceCard({ summary, semesterLabel }) {
  const data = useMemo(() => [
    { label: 'Hadir', value: summary.hadir, color: 'var(--color-success)' },
    { label: 'Izin', value: summary.izin, color: 'var(--color-primary-light)' },
    { label: 'Sakit', value: summary.sakit, color: 'var(--color-warning)' },
    { label: 'Alpha', value: summary.alpha, color: 'var(--color-danger)' },
  ], [summary]);

  return (
    <ChartContainer title="Rekap Kehadiran" subtitle={semesterLabel} height={300} isEmpty={!summary.total_days}>
      <div className="flex h-full flex-col gap-4">
        <div className="min-h-0 flex-1" aria-hidden="true">
          <DonutChart data={data} showLegend={false} centerLabel="Hari belajar" />
        </div>
        <p className="sr-only">Total {summary.total_days} hari belajar.</p>
        <dl className="grid shrink-0 grid-cols-2 gap-x-5 gap-y-1 border-t border-border pt-2">
          {data.map((entry) => (
            <div key={entry.label} className="flex min-h-9 flex-wrap items-center justify-between gap-x-2 gap-y-1">
              <dt className="flex items-center gap-2 text-xs text-text-secondary">
                <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ backgroundColor: entry.color }} aria-hidden="true" />
                {entry.label}
              </dt>
              <dd className="text-sm font-semibold tabular-nums text-text-primary">
                {entry.value} <span className="text-xs font-normal text-text-muted">hari</span>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </ChartContainer>
  );
}
