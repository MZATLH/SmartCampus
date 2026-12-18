export const STATUS_ORDER = ['pending', 'diproses', 'selesai', 'closed', 'digabung'];

export const STATUSES = {
  pending: {
    label: 'Pending',
    badge: 'bg-amber-100 text-amber-800 border-amber-200',
  },
  diproses: {
    label: 'Diproses',
    badge: 'bg-blue-100 text-blue-800 border-blue-200',
  },
  selesai: {
    label: 'Selesai',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
  closed: {
    label: 'Closed',
    badge: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  digabung: {
    label: 'Digabung',
    badge: 'bg-purple-100 text-purple-800 border-purple-200',
  },
};

export const NEXT_STATUSES = {
  pending: ['diproses', 'digabung'],
  diproses: ['selesai'],
  selesai: ['closed'],
  closed: [],
  digabung: [],
};

export const ACTIVE_STATUSES = ['pending', 'diproses'];

export const DECISIONS = {
  UNIK: {
    label: 'Unik',
    badge: 'bg-emerald-100 text-emerald-800 ring-emerald-200',
  },
  DUPLIKAT_DUGAAN: {
    label: 'Dugaan Duplikat',
    badge: 'bg-amber-100 text-amber-800 ring-amber-200',
  },
  DUPLIKAT_TERKONFIRMASI: {
    label: 'Duplikat Terkonfirmasi',
    badge: 'bg-rose-100 text-rose-800 ring-rose-200',
  },
  CEK_AI_GAGAL: {
    label: 'Cek AI Gagal (Fail-Open)',
    badge: 'bg-slate-100 text-slate-700 ring-slate-200',
  },
};

export const AI_STATUSES = {
  selesai: 'Selesai',
  gagal: 'Gagal',
  dilewati: 'Dilewati',
};

export const ROLE_LABELS = {
  pelapor: 'Pelapor',
  sarpras: 'Petugas Sarpras',
  superadmin: 'Superadmin',
};

export const ROLE_DASHBOARDS = {
  pelapor: '/pelapor',
  sarpras: '/sarpras',
  superadmin: '/superadmin',
};

export function isActiveStatus(status) {
  return ACTIVE_STATUSES.includes(status);
}

export function statusLabel(status) {
  return STATUSES[status]?.label ?? status;
}

export function nextStatuses(status) {
  return NEXT_STATUSES[status] ?? [];
}

export function decisionLabel(decision) {
  return DECISIONS[decision]?.label ?? decision;
}

export function buildVirtualFacility(customFacility, customRoom) {
  if (!customFacility && !customRoom) return null;
  return {
    id: null,
    name: customFacility || 'Fasilitas Lainnya',
    is_custom: true,
    category: { id: null, name: 'Lainnya' },
    location: {
      id: null,
      name: customRoom || 'Ruangan Lainnya',
      building: '',
    },
  };
}
