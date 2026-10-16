import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

export default function KPICard({ title, value, subtitle, change, changeLabel, icon: Icon, color = 'primary' }) {
  const colorMap = {
    primary: {
      iconBg: 'bg-primary-50',
      iconText: 'text-primary',
      accent: 'border-l-primary',
    },
    accent: {
      iconBg: 'bg-gold-50',
      iconText: 'text-accent-dark',
      accent: 'border-l-accent',
    },
    success: {
      iconBg: 'bg-success-light',
      iconText: 'text-green-700',
      accent: 'border-l-success',
    },
    warning: {
      iconBg: 'bg-warning-light',
      iconText: 'text-amber-700',
      accent: 'border-l-warning',
    },
    danger: {
      iconBg: 'bg-danger-light',
      iconText: 'text-red-700',
      accent: 'border-l-danger',
    },
  };

  const scheme = colorMap[color] || colorMap.primary;

  const changeColor =
    change > 0 ? 'text-green-600' : change < 0 ? 'text-red-500' : 'text-text-muted';
  const ChangeIcon = change > 0 ? TrendingUp : change < 0 ? TrendingDown : Minus;

  return (
    <div className={`bg-card rounded-2xl border border-border p-5 sm:p-6 shadow-sm shadow-primary/[0.03] border-l-[3px] ${scheme.accent}`}>
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium text-text-secondary">{title}</p>
          <p className="text-3xl font-semibold tracking-tight tabular-nums text-text-primary mt-3 leading-tight">{value}</p>
        </div>
        {Icon && (
          <div className={`shrink-0 p-2.5 rounded-xl ${scheme.iconBg}`}>
            <Icon size={20} className={scheme.iconText} />
          </div>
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
