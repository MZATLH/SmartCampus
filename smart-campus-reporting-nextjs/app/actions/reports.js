'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import {
  addSupporter,
  createReport,
  submitFeedback,
  subscribeReport,
} from '@/lib/reports';

function withMessage(path, key, message) {
  const separator = path.includes('?') ? '&' : '?';
  return `${path}${separator}${key}=${encodeURIComponent(message)}`;
}

function safeReturn(value, fallback) {
  const target = String(value || '');
  if (target.startsWith('/') && !target.startsWith('//')) return target;
  return fallback;
}

export async function createReportAction(formData) {
  const user = await requireUser('pelapor');

  try {
    const result = await createReport({
      user,
      facilityId: formData.get('facility_id'),
      customRoom: formData.get('custom_room'),
      customFacilityType: formData.get('custom_facility_type'),
      customFacilityName: formData.get('custom_facility_name'),
      locationDetail: formData.get('location_detail'),
      description: formData.get('description'),
      photo: formData.get('photo'),
      idempotencyKey: formData.get('idempotency_key'),
    });

    revalidatePath('/', 'layout');

    if (result.outcome === 'duplicate') {
      if (result.checkId) {
        redirect(`/pelapor/duplicate?check=${result.checkId}`);
      }
      redirect('/pelapor?error=' + encodeURIComponent('Laporan terdeteksi sebagai duplikat, tetapi data pemeriksaan tidak ditemukan.'));
    }

    redirect(`/pelapor/reports/${result.report.id}?success=` + encodeURIComponent('Laporan berhasil dibuat dan masuk antrean Sarpras.'));
  } catch (error) {
    if (error?.digest?.startsWith('NEXT_REDIRECT')) throw error;
    redirect('/pelapor/reports/create?error=' + encodeURIComponent(error.message || 'Laporan gagal dibuat.'));
  }
}

export async function supportReportAction(formData) {
  const user = await requireUser('pelapor');
  const reportId = formData.get('report_id');
  const fallback = `/pelapor/reports/${reportId}`;
  const target = safeReturn(formData.get('return_to'), fallback);

  try {
    const created = await addSupporter(reportId, user, formData.get('note'));
    revalidatePath('/', 'layout');
    redirect(
      withMessage(
        target,
        'success',
        created
          ? 'Anda berhasil bergabung sebagai pendukung laporan ini.'
          : 'Anda sudah terdaftar sebagai pendukung laporan ini.',
      ),
    );
  } catch (error) {
    if (error?.digest?.startsWith('NEXT_REDIRECT')) throw error;
    redirect(withMessage(target, 'error', error.message || 'Gagal menambahkan dukungan.'));
  }
}

export async function subscribeReportAction(formData) {
  const user = await requireUser('pelapor');
  const reportId = formData.get('report_id');
  const fallback = `/pelapor/reports/${reportId}`;
  const target = safeReturn(formData.get('return_to'), fallback);

  try {
    const created = await subscribeReport(reportId, user);
    revalidatePath('/', 'layout');
    redirect(
      withMessage(
        target,
        'success',
        created
          ? 'Anda akan diberi tahu saat laporan ini selesai ditangani.'
          : 'Anda sudah terdaftar untuk menerima notifikasi laporan ini.',
      ),
    );
  } catch (error) {
    if (error?.digest?.startsWith('NEXT_REDIRECT')) throw error;
    redirect(withMessage(target, 'error', error.message || 'Gagal mengaktifkan notifikasi.'));
  }
}

export async function feedbackAction(formData) {
  const user = await requireUser('pelapor');
  const reportId = formData.get('report_id');

  try {
    await submitFeedback(reportId, user, formData.get('rating'), formData.get('review'));
    revalidatePath('/', 'layout');
    redirect(
      `/pelapor/reports/${reportId}?success=` +
        encodeURIComponent('Terima kasih. Feedback tersimpan dan laporan ditutup.'),
    );
  } catch (error) {
    if (error?.digest?.startsWith('NEXT_REDIRECT')) throw error;
    redirect(
      `/pelapor/reports/${reportId}?error=` +
        encodeURIComponent(error.message || 'Feedback gagal dikirim.'),
    );
  }
}
