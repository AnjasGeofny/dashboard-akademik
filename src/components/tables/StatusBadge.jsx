import { getStatusColor } from '../../utils/calculations';

export default function StatusBadge({ status }) {
  const colorClass = getStatusColor(status);

  return (
    <span className={`status-badge ${colorClass}`}>
      {status}
    </span>
  );
}
