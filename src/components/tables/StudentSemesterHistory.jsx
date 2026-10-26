import StatusBadge from './StatusBadge';

export default function StudentSemesterHistory({ history, semesterId }) {
  return (
    <section className="min-w-0 rounded-xl border border-border bg-card p-4 sm:p-6">
      <h3 className="text-sm font-semibold text-text-primary">Riwayat Performa per Semester</h3>
      <div className="mt-4 overflow-x-auto" role="region" aria-label="Tabel riwayat performa" tabIndex={0}>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border text-xs text-text-secondary">
            <tr>
              {['Semester', 'Kelas', 'Rata-rata Nilai', 'Kehadiran', 'Status'].map((label) => (
                <th key={label} scope="col" className="whitespace-nowrap px-3 py-3 font-medium">{label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {history.map((entry) => (
              <tr key={entry.semesterId} className={entry.semesterId === semesterId ? 'bg-primary-50' : 'border-b border-border last:border-0'}>
                <th scope="row" className="px-3 py-3 font-medium text-text-primary">
                  {entry.label}
                  {entry.semesterId === semesterId && <span className="block text-xs font-normal text-primary">Sedang dilihat</span>}
                </th>
                <td className="px-3 py-3 text-text-secondary">{entry.className ?? 'Belum tersedia'}</td>
                <td className="px-3 py-3">{entry.avgScore?.toFixed(1) ?? 'Belum tersedia'}</td>
                <td className="px-3 py-3">{entry.attendancePct !== null ? `${entry.attendancePct}%` : 'Belum tersedia'}</td>
                <td className="px-3 py-3">{entry.status ? <StatusBadge status={entry.status} /> : 'Belum tersedia'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
