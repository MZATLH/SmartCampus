import 'server-only';
import { db } from './supabase';
import { STATUSES } from './constants';

export async function createNotification({
  userId,
  type,
  title,
  body,
  reportId = null,
  status = 'pending',
}) {
  const { data, error } = await db
    .from('notifications')
    .insert({
      user_id: userId,
      report_id: reportId,
      type,
      title: String(title || '').slice(0, 200),
      body,
      status,
      attempts: 0,
      next_retry_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
    })
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function notifyRole(roleName, { type, title, body, reportId = null }) {
  const { data: role } = await db
    .from('roles')
    .select('id')
    .eq('name', roleName)
    .maybeSingle();

  if (!role) return 0;

  const { data: users } = await db
    .from('users')
    .select('id')
    .eq('role_id', role.id)
    .eq('is_active', true);

  for (const user of users || []) {
    await createNotification({ userId: user.id, type, title, body, reportId });
  }

  return (users || []).length;
}

async function supporterUserIds(reportId) {
  const { data } = await db
    .from('report_supporters')
    .select('user_id')
    .eq('report_id', reportId);
  return [...new Set((data || []).map((row) => row.user_id))];
}

export async function notifyStatusChanged(report, fromStatus, toStatus, actorId = null) {
  const ids = new Set();
  if (report.reporter_id) ids.add(report.reporter_id);
  for (const id of await supporterUserIds(report.id)) ids.add(id);

  const fromLabel = STATUSES[fromStatus]?.label || fromStatus;
  const toLabel = STATUSES[toStatus]?.label || toStatus;
  const noteSuffix =
    toStatus === 'selesai' && report.completion_note
      ? ` Catatan petugas: ${String(report.completion_note).slice(0, 180)}`
      : '';

  for (const userId of ids) {
    await createNotification({
      userId,
      type: 'report_status_changed',
      title: `Status laporan ${report.ticket_no} berubah`,
      body: `Status berubah dari ${fromLabel} menjadi ${toLabel}.${noteSuffix}`,
      reportId: report.id,
      status: 'sent',
    });
  }

  return ids.size;
}

export async function notifyWatchers(report) {
  const { data: subscriptions } = await db
    .from('report_subscriptions')
    .select('*, user:users(id, name, is_active)')
    .eq('report_id', report.id)
    .is('notified_at', null);

  const ids = [];

  for (const subscription of subscriptions || []) {
    if (!subscription.user || !subscription.user.is_active) continue;

    await createNotification({
      userId: subscription.user_id,
      type: 'watched_report_resolved',
      title: `Laporan ${report.ticket_no} sudah selesai`,
      body: `Laporan yang Anda pantau, ${report.ticket_no}, sudah selesai ditangani. Terima kasih telah menunggu.`,
      reportId: report.id,
      status: 'sent',
    });

    ids.push(subscription.id);
  }

  if (ids.length) {
    await db
      .from('report_subscriptions')
      .update({ notified_at: new Date().toISOString() })
      .filter('id', 'in', '(' + ids.join(',') + ')');
  }

  return ids.length;
}

async function sendEmail(notification, user) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || !user?.email) return false;

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: process.env.MAIL_FROM || 'Smart Campus Reporting <noreply@example.com>',
      to: [user.email],
      subject: notification.title,
      text: notification.body,
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Resend HTTP ${response.status}: ${text.slice(0, 400)}`);
  }

  return true;
}

export async function deliverDue(limit = 25) {
  const now = new Date().toISOString();
  const { data: rows } = await db
    .from('notifications')
    .select('*, user:users(id, name, email), report:reports(ticket_no)')
      .filter('status', 'in', '(pending,failed)')
    .or(`next_retry_at.is.null,next_retry_at.lte.${now}`)
    .order('id')
    .limit(limit);

  let sent = 0;
  let retried = 0;
  const delays = [5, 15, 60];

  for (const notification of rows || []) {
    try {
      await sendEmail(notification, notification.user);
      await db
        .from('notifications')
        .update({
          status: 'sent',
          attempts: (notification.attempts || 0) + 1,
          last_error: null,
          sent_at: new Date().toISOString(),
          next_retry_at: null,
        })
        .eq('id', notification.id);
      sent += 1;
    } catch (error) {
      const attempts = (notification.attempts || 0) + 1;
      const next = new Date(Date.now() + (delays[attempts - 1] || 60) * 60 * 1000);
      await db
        .from('notifications')
        .update({
          status: attempts >= 3 ? 'failed' : 'pending',
          attempts,
          last_error: String(error.message || error).slice(0, 500),
          next_retry_at: attempts >= 3 ? null : next.toISOString(),
        })
        .eq('id', notification.id);
      retried += 1;
    }
  }

  return { sent, retried, checked: (rows || []).length };
}

export async function markNotificationRead(notificationId, userId) {
  await db
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('id', notificationId)
    .eq('user_id', userId);
}

export async function markAllRead(userId) {
  await db
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('user_id', userId)
    .is('read_at', null);
}

export async function pollNotifications(userId) {
  const [{ count }, { data }] = await Promise.all([
    db
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .is('read_at', null),
    db
      .from('notifications')
      .select('id, title, body, read_at, report_id, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(5),
  ]);

  return {
    unread: count || 0,
    items: (data || []).map((row) => ({
      ...row,
      body: row.body?.length > 120 ? `${row.body.slice(0, 120)}…` : row.body,
    })),
  };
}
