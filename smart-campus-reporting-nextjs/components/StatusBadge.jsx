import { STATUSES } from '@/lib/constants';

export default function StatusBadge({ status }) {
  const config = STATUSES[status] || {
    label: status || '—',
    badge: 'bg-slate-100 text-slate-700 border-slate-200',
  };
  return <span className={`badge ${config.badge}`}>{config.label}</span>;
}
