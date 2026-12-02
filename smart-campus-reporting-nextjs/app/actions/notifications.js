'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/supabase';
import { markAllRead, markNotificationRead } from '@/lib/notifications';

const PUBLIC_TYPES = ['duplicate_detected', 'watched_report_resolved', 'watch_confirmed'];

export async function markReadAction(formData) {
  const user = await requireUser();
  const id = formData.get('id');

  if (!id) redirect('/notifications');

  const { data: notification } = await db
    .from('notifications')
    .select('*')
    .eq('id', id)
    .eq('user_id', user.id)
    .maybeSingle();

  if (!notification) {
    redirect('/notifications?error=' + encodeURIComponent('Notifikasi tidak ditemukan.'));
  }

  await markNotificationRead(notification.id, user.id);
  revalidatePath('/notifications');

  if (!notification.report_id) {
    redirect('/notifications?success=' + encodeURIComponent('Notifikasi ditandai sudah dibaca.'));
  }

  const { data: report } = await db
    .from('reports')
    .select('id, ticket_no')
    .eq('id', notification.report_id)
    .maybeSingle();

  if (!report) {
    redirect('/notifications?success=' + encodeURIComponent('Notifikasi ditandai sudah dibaca.'));
  }

  if (user.role_name === 'pelapor') {
    if (PUBLIC_TYPES.includes(notification.type)) {
      redirect(`/laporan/${report.ticket_no}`);
    }
    redirect(`/pelapor/reports/${report.id}`);
  }

  if (user.role_name === 'sarpras') {
    redirect(`/sarpras/reports/${report.id}`);
  }

  redirect('/notifications?success=' + encodeURIComponent('Notifikasi ditandai sudah dibaca.'));
}

export async function markAllReadAction() {
  const user = await requireUser();
  await markAllRead(user.id);
  revalidatePath('/notifications');
  redirect('/notifications?success=' + encodeURIComponent('Semua notifikasi ditandai sudah dibaca.'));
}
