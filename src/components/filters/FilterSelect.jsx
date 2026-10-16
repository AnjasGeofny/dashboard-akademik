export default function FilterSelect({ label, value, options, onChange, allLabel = 'Semua' }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-[11px] font-medium text-text-secondary uppercase tracking-wide">
        {label}
      </label>
      <select
        value={value || ''}
        onChange={(e) => onChange(e.target.value || null)}
        className="px-3 py-2 bg-card border border-border rounded-lg text-sm text-text-primary
                   focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary-light
                   transition-colors appearance-none cursor-pointer
                   bg-[url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2212%22%20height%3D%2212%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%2394a3b8%22%20stroke-width%3D%222%22%3E%3Cpath%20d%3D%22m6%209%206%206%206-6%22%2F%3E%3C%2Fsvg%3E')]
                   bg-[length:12px] bg-[right_8px_center] bg-no-repeat pr-7"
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
