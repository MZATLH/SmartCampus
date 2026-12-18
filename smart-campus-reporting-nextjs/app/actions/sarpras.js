'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { assignPriority, mergeDuplicate, rejectDuplicate, updateStatus } from '@/lib/reports';
import { STATUSES } from '@/lib/constants';

function reportPath(reportId, key, message) {
  return `/sarpras/reports/${reportId}?${key}=${encodeURIComponent(message)}`;
}

export async function priorityAction(formData) {
  const user = await requireUser('sarpras');
  const reportId = formData.get('report_id');

  try {
    await assignPriority(reportId, formData.get('priority_id'), user);
    revalidatePath('/', 'layout');
    redirect(reportPath(reportId, 'success', 'Prioritas laporan berhasil diperbarui.'));
  } catch (error) {
    if (error?.digest?.startsWith('NEXT_REDIRECT')) throw error;
    redirect(reportPath(reportId, 'error', error.message || 'Prioritas gagal diperbarui.'));
  }
}

export async function statusAction(formData) {
  const user = await requireUser('sarpras');
  const reportId = formData.get('report_id');
  const next = String(formData.get('status') || '');

  try {
    await updateStatus(
      reportId,
      next,
      user,
      formData.get('note'),
      formData.get('completion_photo'),
    );
    revalidatePath('/', 'layout');
    redirect(
      reportPath(
        reportId,
        'success',
        `Status laporan berhasil diubah menjadi ${STATUSES[next]?.label || next}.`,
      ),
    );
  } catch (error) {
    if (error?.digest?.startsWith('NEXT_REDIRECT')) throw error;
    redirect(reportPath(reportId, 'error', error.message || 'Status gagal diubah.'));
  }
}

export async function reviewDecisionAction(formData) {
  const user = await requireUser('sarpras');
  const reportId = formData.get('report_id');
  const action = String(formData.get('action') || '');

  try {
    if (action === 'merge') {
      await mergeDuplicate(reportId, user, formData.get('note'));
    } else {
      await rejectDuplicate(reportId, user, formData.get('note'));
    }

    revalidatePath('/', 'layout');
    redirect(
      '/sarpras/review?success=' +
        encodeURIComponent(
          action === 'merge'
            ? 'Laporan berhasil digabungkan ke laporan induk.'
            : 'Laporan dinyatakan bukan duplikat dan siap diproses.',
        ),
    );
  } catch (error) {
    if (error?.digest?.startsWith('NEXT_REDIRECT')) throw error;
    redirect(
      `/sarpras/review/${reportId}?error=` + encodeURIComponent(error.message || 'Keputusan gagal disimpan.'),
    );
  }
}
