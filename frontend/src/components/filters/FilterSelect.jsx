import { useId } from 'react';

export default function FilterSelect({ label, value, options, onChange, allLabel = 'Semua' }) {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-1 basis-36 flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-medium text-text-secondary">
        {label}
      </label>
      <select
        id={id}
        value={value || ''}
        onChange={(e) => onChange(e.target.value || null)}
        className="h-11 w-full min-w-0 px-3 bg-card border border-border rounded-md text-xs text-text-primary transition-colors hover:border-primary-light"
      >
        <option value="">{allLabel}</option>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}
