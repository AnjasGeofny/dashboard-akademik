import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

export default function KPICard({ title, value, subtitle, change, changeLabel, icon: Icon, color = 'primary', inline = false }) {
  const isTextValue = typeof value === 'string' && value.length > 10;

  const changeColor =
    change > 0 ? 'text-green-700' : change < 0 ? 'text-red-600' : 'text-text-muted';
  const ChangeIcon = change > 0 ? TrendingUp : change < 0 ? TrendingDown : Minus;

  return (
    <div className={`min-w-0 p-4 sm:p-5 ${inline ? 'report-metric' : 'bg-card rounded-lg border border-border'}`}>
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium text-text-secondary">{title}</p>
          <p className={`${isTextValue ? 'text-lg sm:text-xl' : 'text-3xl sm:text-4xl'} font-semibold tracking-tight tabular-nums ${color === 'danger' ? 'text-danger' : 'text-primary'} mt-3 leading-tight break-words`}>{value}</p>
        </div>
        {Icon && (
          <Icon size={17} aria-hidden="true" className={`shrink-0 text-text-muted mt-0.5 ${inline ? 'hidden sm:block' : ''}`} />
        )}
      </div>
      {(change !== undefined && change !== null) && (
        <div className={`flex flex-wrap items-center gap-1 text-[11px] ${changeColor}`}>
          <ChangeIcon size={14} className="shrink-0" />
          <span className="font-semibold">{change > 0 ? '+' : ''}{change}%</span>
          {changeLabel && <span className="text-text-muted ml-1 font-medium">{changeLabel}</span>}
        </div>
      )}
      {subtitle && !change && change !== 0 && (
        <p className="text-[11px] text-text-muted mt-1 font-medium">{subtitle}</p>
      )}
    </div>
  );
}
