import 'server-only';
import { unstable_cache } from 'next/cache';
import { db } from './supabase';
import { ACTIVE_STATUSES, buildVirtualFacility } from './constants';

function inFilter(query, column, values) {
  const list = (values || []).filter((value) => value !== null && value !== undefined && value !== '');
  if (list.length === 0) return query;

  const encoded = list
    .map((value) =>
      typeof value === 'number'
        ? String(value)
        : '"' + String(value).replace(/"/g, '\\"') + '"',
    )
    .join(',');
  return query.filter(column, 'in', '(' + encoded + ')');
}

export function photoUrl(report) {
  if (!report?.id) return '';
  return `/api/photo/${report.id}`;
}

function cleanSearch(value) {
  return String(value || '')
    .replace(/[,()%*]/g, ' ')
    .trim();
}

export const getRoles = unstable_cache(
  async () => {
    const { data } = await db.from('roles').select('*').order('level');
    return data || [];
  },
  ['master-roles'],
  { revalidate: 300, tags: ['master-data'] },
);

export const getCategories = unstable_cache(
  async () => {
    const { data } = await db.from('facility_categories').select('*').order('name');
    return data || [];
  },
  ['master-categories'],
  { revalidate: 300, tags: ['master-data'] },
);

export const getLocations = unstable_cache(
  async () => {
    const { data } = await db.from('locations').select('*').order('name');
    return data || [];
  },
  ['master-locations'],
  { revalidate: 300, tags: ['master-data'] },
);

const getAllFacilitiesCached = unstable_cache(
  async () => {
    const { data } = await db
      .from('facilities')
      .select('*, category:facility_categories(*), location:locations(*)')
      .order('name');
    return data || [];
  },
  ['master-facilities'],
  { revalidate: 300, tags: ['master-data'] },
);

export async function getFacilities({ activeOnly = false } = {}) {
  const all = await getAllFacilitiesCached();
  return activeOnly ? all.filter((item) => item.is_active) : all;
}

export const getPriorities = unstable_cache(
  async () => {
    const { data } = await db.from('priorities').select('*').order('weight');
    return data || [];
  },
  ['master-priorities'],
  { revalidate: 300, tags: ['master-data'] },
);

export async function getUserById(id) {
  const { data } = await db
    .from('users')
    .select('id, name, username, email, role_id, is_active, created_at, role:roles(id, name, level)')
    .eq('id', id)
    .maybeSingle();
  if (!data) return null;
  return { ...data, role_name: data.role?.name ?? null };
}

export async function getUsersPage({ page = 1, perPage = 12 } = {}) {
  const from = (Math.max(1, page) - 1) * perPage;
  const { data, count } = await db
    .from('users')
    .select('*, role:roles(id, name, level)', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, from + perPage - 1);

  return {
    items: (data || []).map((row) => ({ ...row, role_name: row.role?.name ?? null })),
    total: count || 0,
  };
}

async function reportMaps(rows) {
  const facilityIds = [...new Set(rows.map((row) => row.facility_id).filter(Boolean))];
  const userIds = [
    ...new Set(
      rows.flatMap((row) => [row.reporter_id, row.reviewed_by]).filter(Boolean),
    ),
  ];
  const priorityIds = [...new Set(rows.map((row) => row.priority_id).filter(Boolean))];
  const parentIds = [
    ...new Set(rows.flatMap((row) => [row.parent_id, row.suspected_parent_id]).filter(Boolean)),
  ];

  const [facilities, users, priorities, parents] = await Promise.all([
    facilityIds.length
      ? inFilter(
          db
            .from('facilities')
            .select('*, category:facility_categories(*), location:locations(*)'),
          'id',
          facilityIds,
        )
      : Promise.resolve({ data: [] }),
    userIds.length
      ? db
          .from('users')
          .select('id, name, username, email, role_id')
          .filter('id', 'in', '(' + userIds.join(',') + ')')
      : Promise.resolve({ data: [] }),
    priorityIds.length
      ? db.from('priorities').select('*').filter('id', 'in', '(' + priorityIds.join(',') + ')')
      : Promise.resolve({ data: [] }),
    parentIds.length
      ? db
          .from('reports')
          .select('id, ticket_no, status')
          .filter('id', 'in', '(' + parentIds.join(',') + ')')
      : Promise.resolve({ data: [] }),
  ]);

  return {
    facilityMap: new Map((facilities.data || []).map((row) => [row.id, row])),
    userMap: new Map((users.data || []).map((row) => [row.id, row])),
    priorityMap: new Map((priorities.data || []).map((row) => [row.id, row])),
    parentMap: new Map((parents.data || []).map((row) => [row.id, row])),
  };
}

export async function hydrateReports(rows) {
  if (!rows || rows.length === 0) return [];
  const maps = await reportMaps(rows);

  return rows.map((row) => ({
    ...row,
    facility:
      maps.facilityMap.get(row.facility_id) ||
      buildVirtualFacility(row.custom_facility, row.custom_room),
    reporter: maps.userMap.get(row.reporter_id) || null,
    priority: maps.priorityMap.get(row.priority_id) || null,
    parent: maps.parentMap.get(row.parent_id) || null,
    suspected_parent: maps.parentMap.get(row.suspected_parent_id) || null,
  }));
}

export async function attachSupporterCounts(rows) {
  if (!rows || rows.length === 0) return [];
  const ids = rows.map((row) => row.id);
  const { data } = await db
    .from('report_supporters')
    .select('report_id')
    .filter('report_id', 'in', '(' + ids.join(',') + ')');

  const counts = {};
  for (const row of data || []) {
    counts[row.report_id] = (counts[row.report_id] || 0) + 1;
  }

  return rows.map((row) => ({ ...row, supporters_count: counts[row.id] || 0 }));
}

export async function getReportById(id) {
  const { data } = await db.from('reports').select('*').eq('id', id).maybeSingle();
  if (!data) return null;
  const [report] = await hydrateReports([data]);
  return report;
}

export async function getReportByTicket(ticket) {
  const { data } = await db
    .from('reports')
    .select('*')
    .eq('ticket_no', ticket)
    .maybeSingle();
  if (!data) return null;
  const [report] = await hydrateReports([data]);
  return report;
}

export async function getReportBundle(report) {
  if (!report) return null;

  const [supporters, logs, feedback, checks, merged, parent, suspectedParent] =
    await Promise.all([
      db
        .from('report_supporters')
        .select('*, user:users(id, name, username)')
        .eq('report_id', report.id)
        .order('created_at'),
      db
        .from('report_status_logs')
        .select('*, actor:users!changed_by(id, name, username)')
        .eq('report_id', report.id)
        .order('id'),
      db.from('feedback').select('*').eq('report_id', report.id).maybeSingle(),
      db
        .from('duplicate_checks')
        .select('*')
        .eq('report_id', report.id)
        .order('id', { ascending: false }),
      db.from('reports').select('*').eq('parent_id', report.id).order('created_at'),
      report.parent_id ? getReportById(report.parent_id) : Promise.resolve(null),
      report.suspected_parent_id ? getReportById(report.suspected_parent_id) : Promise.resolve(null),
    ]);

  const checkRows = checks.data || [];
  const matchedIds = [...new Set(checkRows.map((row) => row.matched_report_id).filter(Boolean))];

  const [mergedReports, matchedRes] = await Promise.all([
    hydrateReports(merged.data || []),
    matchedIds.length
      ? db
          .from('reports')
          .select('id, ticket_no, status')
          .filter('id', 'in', '(' + matchedIds.join(',') + ')')
      : Promise.resolve({ data: [] }),
  ]);

  const matchedMap = new Map((matchedRes.data || []).map((row) => [row.id, row]));

  return {
    ...report,
    supporters: supporters.data || [],
    statusLogs: logs.data || [],
    feedback: feedback.data || null,
    duplicateChecks: checkRows.map((row) => ({
      ...row,
      matchedReport: matchedMap.get(row.matched_report_id) || null,
    })),
    mergedReports,
    parent,
    suspectedParent,
  };
}

async function applyCommonFilters(query, filters) {
  if (filters.q) {
    const search = cleanSearch(filters.q);
    if (search) {
      const [{ data: byName }, { data: locations }] = await Promise.all([
        db.from('facilities').select('id').ilike('name', `%${search}%`),
        db
          .from('locations')
          .select('id')
          .or(`name.ilike.%${search}%,building.ilike.%${search}%`),
      ]);

      let facilityIds = [...new Set((byName || []).map((row) => row.id))];

      const locationIds = [...new Set((locations || []).map((row) => row.id))];
      if (locationIds.length > 0) {
        const { data: byLocation } = await db
          .from('facilities')
          .select('id')
          .filter('location_id', 'in', '(' + locationIds.join(',') + ')');
        facilityIds = [...new Set([...facilityIds, ...(byLocation || []).map((row) => row.id)])];
      }

      let clause = `ticket_no.ilike.%${search}%,description.ilike.%${search}%,location_detail.ilike.%${search}%,custom_room.ilike.%${search}%,custom_facility.ilike.%${search}%`;
      if (facilityIds.length) clause += `,facility_id.in.(${facilityIds.join(',')})`;

      query = query.or(clause);
    }
  }

  if (filters.status && !['aktif', 'selesai', 'semua'].includes(filters.status)) {
    query = query.eq('status', filters.status);
  }
  if (filters.priority_id) query = query.eq('priority_id', filters.priority_id);
  if (filters.facility_id) query = query.eq('facility_id', filters.facility_id);
  if (filters.needs_review) query = query.eq('needs_review', true);
  if (filters.from) query = query.gte('created_at', `${filters.from}T00:00:00.000+07:00`);
  if (filters.to) query = query.lte('created_at', `${filters.to}T23:59:59.999+07:00`);

  return { query };
}

export async function getReportsPage(filters = {}, { page = 1, perPage = 10 } = {}) {
  const from = (Math.max(1, page) - 1) * perPage;
  let query = db.from('reports').select('*', { count: 'exact' });

  ({ query } = await applyCommonFilters(query, filters));

  if (filters.category_id) {
    const { data: scoped } = await db
      .from('facilities')
      .select('id')
      .eq('category_id', filters.category_id);

    const facilityIds = [...new Set((scoped || []).map((row) => row.id))];
    if (facilityIds.length === 0) {
      return { items: [], total: 0, page, perPage };
    }
    if (facilityIds.length > 0) {
      query = query.filter('facility_id', 'in', '(' + facilityIds.join(',') + ')');
    }
  }

  if (filters.reporterOrSupported) {
    const { data: supported } = await db
      .from('report_supporters')
      .select('report_id')
      .eq('user_id', filters.reporterOrSupported);

    const ids = [...new Set((supported || []).map((row) => row.report_id))];
    let orClause = `reporter_id.eq.${filters.reporterOrSupported}`;
    if (ids.length) orClause += `,id.in.(${ids.join(',')})`;
    query = query.or(orClause);
  }

  if (filters.ids) {
    if (filters.ids.length === 0) {
      return { items: [], total: 0, page, perPage };
    }
    if (filters.ids.length > 0) {
      query = query.filter('id', 'in', '(' + filters.ids.join(',') + ')');
    }
  }

  if (filters.status === 'aktif') {
    query = query.filter('status', 'in', '(' + ACTIVE_STATUSES.join(',') + ')');
  } else if (filters.status === 'selesai') {
    query = query.filter('status', 'in', '(selesai,closed)');
  }

  if (filters.excludeMerged) query = query.neq('status', 'digabung');

  const { data, count } = await query
    .order('created_at', { ascending: false })
    .range(from, from + perPage - 1);

  const rows = data || [];
  const [hydrated, withCounts] = await Promise.all([
    hydrateReports(rows),
    attachSupporterCounts(rows),
  ]);

  const countMap = new Map(withCounts.map((row) => [row.id, row.supporters_count || 0]));
  const items = hydrated.map((row) => ({
    ...row,
    supporters_count: countMap.get(row.id) || 0,
  }));

  return { items, total: count || 0, page, perPage };
}

export async function getPublicReports(filters = {}, pagination = {}) {
  return getReportsPage(
    { ...filters, excludeMerged: true },
    { perPage: 12, ...pagination },
  );
}

export async function getNotifications(userId, { page = 1, perPage = 10 } = {}) {
  const from = (Math.max(1, page) - 1) * perPage;
  const { data, count } = await db
    .from('notifications')
    .select('*, report:reports(id, ticket_no, status)', { count: 'exact' })
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .range(from, from + perPage - 1);

  return { items: data || [], total: count || 0, page, perPage };
}

export async function getUnreadCount(userId) {
  const { count } = await db
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .is('read_at', null);
  return count || 0;
}

export async function getRecentNotifications(userId, limit = 5) {
  const { data } = await db
    .from('notifications')
    .select('id, title, body, read_at, report_id, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit);
  return data || [];
}

export async function getDuplicateCheck(id) {
  const { data } = await db
    .from('duplicate_checks')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  if (!data) return null;

  const [facilityRes, matchedRes] = await Promise.all([
    data.facility_id
      ? db
          .from('facilities')
          .select('*, category:facility_categories(*), location:locations(*)')
          .eq('id', data.facility_id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    data.matched_report_id ? getReportById(data.matched_report_id) : Promise.resolve(null),
  ]);

  return {
    ...data,
    facility:
      facilityRes.data || buildVirtualFacility(data.custom_facility, data.custom_room),
    matchedReport: matchedRes || null,
  };
}

export async function getDuplicateChecksPage(filters = {}, { page = 1, perPage = 15 } = {}) {
  const from = (Math.max(1, page) - 1) * perPage;
  let query = db.from('duplicate_checks').select('*', { count: 'exact' });

  if (filters.decision) query = query.eq('decision', filters.decision);
  if (filters.ai_status === 'sukses') query = query.is('ai_error', null);
  if (filters.ai_status === 'gagal') query = query.not('ai_error', 'is', null);
  if (filters.facility_id) query = query.eq('facility_id', filters.facility_id);
  if (filters.from) query = query.gte('created_at', `${filters.from}T00:00:00.000+07:00`);
  if (filters.to) query = query.lte('created_at', `${filters.to}T23:59:59.999+07:00`);

  const { data, count } = await query
    .order('id', { ascending: false })
    .range(from, from + perPage - 1);

  const rows = data || [];
  const facilityIds = [...new Set(rows.map((row) => row.facility_id).filter(Boolean))];
  const userIds = [...new Set(rows.map((row) => row.user_id).filter(Boolean))];
  const reportIds = [
    ...new Set(rows.flatMap((row) => [row.report_id, row.matched_report_id]).filter(Boolean)),
  ];

  const [facilities, users, reports] = await Promise.all([
    facilityIds.length
      ? inFilter(
          db.from('facilities').select('*, location:locations(*)'),
          'id',
          facilityIds,
        )
      : Promise.resolve({ data: [] }),
    userIds.length
      ? inFilter(db.from('users').select('id, name, username'), 'id', userIds)
      : Promise.resolve({ data: [] }),
    reportIds.length
      ? inFilter(db.from('reports').select('id, ticket_no, status'), 'id', reportIds)
      : Promise.resolve({ data: [] }),
  ]);

  const facilityMap = new Map((facilities.data || []).map((row) => [row.id, row]));
  const userMap = new Map((users.data || []).map((row) => [row.id, row]));
  const reportMap = new Map((reports.data || []).map((row) => [row.id, row]));

  return {
    items: rows.map((row) => ({
      ...row,
      facility:
        facilityMap.get(row.facility_id) ||
        buildVirtualFacility(row.custom_facility, row.custom_room),
      user: userMap.get(row.user_id) || null,
      report: reportMap.get(row.report_id) || null,
      matchedReport: reportMap.get(row.matched_report_id) || null,
    })),
    total: count || 0,
    page,
    perPage,
  };
}

export async function getDuplicateSummary() {
  const [total, confirmed, suspected, failed] = await Promise.all([
    db.from('duplicate_checks').select('id', { count: 'exact', head: true }),
    db
      .from('duplicate_checks')
      .select('id', { count: 'exact', head: true })
      .eq('decision', 'DUPLIKAT_TERKONFIRMASI'),
    db
      .from('duplicate_checks')
      .select('id', { count: 'exact', head: true })
      .eq('decision', 'DUPLIKAT_DUGAAN'),
    db
      .from('duplicate_checks')
      .select('id', { count: 'exact', head: true })
      .eq('decision', 'CEK_AI_GAGAL'),
  ]);

  return {
    total: total.count || 0,
    confirmed: confirmed.count || 0,
    suspected: suspected.count || 0,
    failed: failed.count || 0,
  };
}
