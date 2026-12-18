import 'server-only';
import { db } from './supabase';
import { STATUS_ORDER } from './constants';

const MONTH_FORMATTER = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'UTC',
  month: 'short',
  year: 'numeric',
});

const JAKARTA = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
});

function jakartaNow() {
  const parts = {};
  for (const part of JAKARTA.formatToParts(new Date())) {
    if (part.type !== 'literal') parts[part.type] = Number(part.value);
  }
  return { year: parts.year, month: parts.month - 1 };
}

function reportMonth(value) {
  const parts = {};
  for (const part of JAKARTA.formatToParts(new Date(value))) {
    if (part.type !== 'literal') parts[part.type] = Number(part.value);
  }
  return { year: parts.year, month: parts.month - 1 };
}

function buildMonths(reports) {
  const now = jakartaNow();

  return Array.from({ length: 6 }, (_, index) => {
    const offset = 5 - index;
    const date = new Date(Date.UTC(now.year, now.month - offset, 1));
    const year = date.getUTCFullYear();
    const month = date.getUTCMonth();
    const total = reports.filter((row) => {
      const created = reportMonth(row.created_at);
      return created.month === month && created.year === year;
    }).length;
    return {
      label: MONTH_FORMATTER.format(date).replace(/\b([a-z])/g, (c) => c.toUpperCase()),
      total,
    };
  });
}

function startOfDay(value) {
  return new Date(`${value}T00:00:00+07:00`).getTime();
}

function endOfDay(value) {
  return new Date(`${value}T23:59:59.999+07:00`).getTime();
}

export async function getStatistics({ from = '', to = '', categoryId = '', locationId = '' } = {}) {
  const scoped = Boolean(categoryId || locationId);
  let facilityIds = null;

  if (scoped) {
    let facilityQuery = db.from('facilities').select('id');
    if (categoryId) facilityQuery = facilityQuery.eq('category_id', categoryId);
    if (locationId) facilityQuery = facilityQuery.eq('location_id', locationId);

    const { data } = await facilityQuery;
    facilityIds = [...new Set((data || []).map((row) => row.id))];

    if (facilityIds.length === 0) {
      return { ...emptyStatistics(), per_month: buildMonths([]) };
    }
  }

  let reportQuery = db
    .from('reports')
    .select(
      'id, status, created_at, completed_at, needs_review, reviewed_at, parent_id, priority_id, custom_room, custom_facility, facility:facilities(*, category:facility_categories(*), location:locations(*)), feedback:feedback(rating), priority:priorities(name)',
    )
    .order('created_at');

  if (facilityIds) {
    const values = '(' + facilityIds.join(',') + ')';
    reportQuery = reportQuery.filter('facility_id', 'in', values);
  }

  let checkQuery = db.from('duplicate_checks').select('id, decision, created_at, facility_id');
  if (facilityIds) {
    const values = '(' + facilityIds.join(',') + ')';
    checkQuery = checkQuery.filter('facility_id', 'in', values);
  }

  const [{ data: reportRows }, { data: checkRows }] = await Promise.all([
    reportQuery,
    checkQuery,
  ]);

  let reports = reportRows || [];
  let checks = checkRows || [];

  if (from || to) {
    const lower = from ? startOfDay(from) : null;
    const upper = to ? endOfDay(to) : null;

    reports = reports.filter((row) => {
      const time = new Date(row.created_at).getTime();
      if (lower !== null && time < lower) return false;
      if (upper !== null && time > upper) return false;
      return true;
    });

    checks = checks.filter((row) => {
      const time = new Date(row.created_at).getTime();
      if (lower !== null && time < lower) return false;
      if (upper !== null && time > upper) return false;
      return true;
    });
  }

  const { data: supporterRows } = await db
    .from('report_supporters')
    .select('id, report_id, created_at');
  let supporters = supporterRows || [];

  if (from || to) {
    const lower = from ? startOfDay(from) : null;
    const upper = to ? endOfDay(to) : null;
    supporters = supporters.filter((row) => {
      const time = new Date(row.created_at).getTime();
      if (lower !== null && time < lower) return false;
      if (upper !== null && time > upper) return false;
      return true;
    });
  }

  const statusCounts = Object.fromEntries(
    STATUS_ORDER.map((status) => [status, reports.filter((row) => row.status === status).length]),
  );

  const duplicatesPrevented = checks.filter(
    (row) => row.decision === 'DUPLIKAT_TERKONFIRMASI',
  ).length;
  const suspected = checks.filter((row) => row.decision === 'DUPLIKAT_DUGAAN').length;
  const aiFailed = checks.filter((row) => row.decision === 'CEK_AI_GAGAL').length;

  const merged = reports.filter((row) => row.status === 'digabung').length;
  const rejectedReviews = reports.filter(
    (row) =>
      row.needs_review === false &&
      row.reviewed_at &&
      !row.parent_id &&
      row.status !== 'digabung',
  ).length;
  const reviewTotal = merged + rejectedReviews;

  const completed = reports.filter((row) => row.completed_at);
  const avgCompletionHours = completed.length
    ? Math.round(
        (completed.reduce((total, row) => {
          const start = new Date(row.created_at).getTime();
          const end = new Date(row.completed_at).getTime();
          return total + Math.max(0, end - start) / (1000 * 60 * 60);
        }, 0) /
          completed.length) *
          10,
      ) / 10
    : null;

  const rated = reports.filter((row) => row.feedback?.[0] || row.feedback);
  const avgRating = rated.length
    ? Math.round(
        (rated.reduce((total, row) => {
          const feedback = Array.isArray(row.feedback) ? row.feedback[0] : row.feedback;
          return total + Number(feedback?.rating || 0);
        }, 0) /
          rated.length) *
          10,
      ) / 10
    : null;

  const groupCount = (keyFn, fallback, sort = true) => {
    const map = new Map();
    for (const row of reports) {
      const key = keyFn(row) || fallback;
      map.set(key, (map.get(key) || 0) + 1);
    }
    const rows = [...map.entries()].map(([label, total]) => ({ label, total }));
    return sort ? rows.sort((a, b) => b.total - a.total) : rows;
  };

  const perCategory = groupCount(
    (row) => row.facility?.category?.name || (row.custom_facility ? 'Lainnya' : null),
    'Tanpa kategori',
  );
  const perLocation = groupCount(
    (row) => row.facility?.location?.name || row.custom_room,
    'Tanpa lokasi',
  );
  const priorityCounts = groupCount((row) => row.priority?.name, 'Belum ditetapkan', false);

  const months = buildMonths(reports);

  return {
    total: reports.length,
    unique: reports.filter((row) => row.status !== 'digabung').length,
    active: reports.filter((row) => ['pending', 'diproses'].includes(row.status)).length,
    status_counts: statusCounts,
    duplicates_prevented: duplicatesPrevented,
    suspected,
    ai_failed: aiFailed,
    total_checks: checks.length,
    supporters: supporters.length,
    review_accuracy: reviewTotal > 0 ? Math.round((merged / reviewTotal) * 1000) / 10 : null,
    avg_completion_hours: avgCompletionHours,
    avg_rating: avgRating,
    per_category: perCategory,
    per_location: perLocation,
    per_month: months,
    priority_counts: priorityCounts,
  };
}

function emptyStatistics() {
  return {
    total: 0,
    unique: 0,
    active: 0,
    status_counts: Object.fromEntries(STATUS_ORDER.map((status) => [status, 0])),
    duplicates_prevented: 0,
    suspected: 0,
    ai_failed: 0,
    total_checks: 0,
    supporters: 0,
    review_accuracy: null,
    avg_completion_hours: null,
    avg_rating: null,
    per_category: [],
    per_location: [],
    per_month: [],
    priority_counts: [],
  };
}
