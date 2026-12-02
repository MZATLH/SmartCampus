import { DECISIONS } from '@/lib/constants';

export default function ResultBadge({ decision }) {
  const config = DECISIONS[decision] || {
    label: decision || '—',
    badge: 'bg-slate-100 text-slate-700 ring-slate-200',
  };
  return <span className={`badge ${config.badge}`}>{config.label}</span>;
}
