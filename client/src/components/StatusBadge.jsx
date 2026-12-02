const LABELS = {
  available: 'Available',
  seated: 'Seated',
  reserved: 'Reserved',
  overdue: 'Overdue',
  confirmed: 'Confirmed',
  late: '15m Late',
  completed: 'Completed',
  cancelled: 'Cancelled',
  noshow: 'No-Show',
  waiting: 'Waiting',
  notified: 'Notified',
  VIP: 'VIP',
  Regular: 'Regular',
  New: 'New',
  'No-Show Risk': 'No-Show Risk',
};

export default function StatusBadge({ status, label }) {
  const key = String(status || 'neutral');
  const classKey =
    key === 'VIP'
      ? 'vip'
      : key === 'No-Show Risk'
        ? 'noshow'
        : key === 'Regular' || key === 'New'
          ? 'neutral'
          : key.toLowerCase();

  return <span className={`badge badge-${classKey}`}>{label || LABELS[key] || key}</span>;
}
