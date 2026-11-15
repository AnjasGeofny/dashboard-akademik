import { getStatusColor } from '../../utils/status';

export default function StatusBadge({ status }) {
  const colorClass = getStatusColor(status);

  return (
    <span className={`status-badge ${colorClass}`}>
      {status || 'Data belum lengkap'}
    </span>
  );
}
