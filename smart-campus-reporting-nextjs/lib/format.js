const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const LONG_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

// The Laravel app runs on Asia/Jakarta, so render every timestamp in the same
// wall-clock timezone regardless of where the Next.js server is hosted.
const JAKARTA = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

function toDate(value) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function parts(value) {
  const date = toDate(value);
  if (!date) return null;

  const output = {};
  for (const part of JAKARTA.formatToParts(date)) {
    if (part.type !== 'literal') output[part.type] = part.value;
  }

  return {
    day: output.day,
    month: Number(output.month) - 1,
    year: output.year,
    hour: output.hour,
    minute: output.minute,
  };
}

export function formatDate(value) {
  const date = parts(value);
  if (!date) return '—';
  return `${date.day} ${SHORT_MONTHS[date.month]} ${date.year}`;
}

export function formatLongDate(value) {
  const date = parts(value);
  if (!date) return '—';
  return `${date.day} ${LONG_MONTHS[date.month]} ${date.year}`;
}

export function formatDateTime(value) {
  const date = parts(value);
  if (!date) return '—';
  return `${date.day} ${SHORT_MONTHS[date.month]} ${date.year} ${date.hour}:${date.minute}`;
}

export function formatLongDateTime(value) {
  const date = parts(value);
  if (!date) return '—';
  return `${date.day} ${LONG_MONTHS[date.month]} ${date.year}, ${date.hour}:${date.minute}`;
}

export function timeAgo(value) {
  const date = toDate(value);
  if (!date) return '';
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);

  if (seconds < 45) return 'baru saja';
  if (seconds < 90) return '1 menit yang lalu';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} menit yang lalu`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} jam yang lalu`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} hari yang lalu`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months} bulan yang lalu`;
  return `${Math.floor(months / 12)} tahun yang lalu`;
}

export function initials(name) {
  if (!name) return '?';
  const parts = String(name)
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function percent(value) {
  return `${Math.round(Number(value || 0) * 100)}%`;
}

export function shortLabel(facility) {
  if (!facility) return '—';
  return `${facility.name} · ${facility.location?.name ?? '-'}`;
}

export function maskName(name) {
  if (!name) return 'Pelapor';
  const parts = String(name).trim().split(/\s+/);
  return parts
    .map((part, index) => (index === 0 ? part : `${part[0] ?? ''}.`))
    .join(' ');
}
