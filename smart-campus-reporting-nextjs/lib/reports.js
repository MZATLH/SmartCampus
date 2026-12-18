import 'server-only';
import { createHash, randomUUID } from 'node:crypto';
import { db, storageBucket } from './supabase';
import { ACTIVE_STATUSES, buildVirtualFacility, NEXT_STATUSES, STATUSES } from './constants';
import { assessDuplicates } from './gemini';
import {
  createNotification,
  notifyRole,
  notifyStatusChanged,
  notifyWatchers,
} from './notifications';

const RATE_LIMIT = Number(process.env.REPORT_RATE_LIMIT_PER_HOUR || 5);
const MAX_PHOTO_KB = Number(process.env.REPORT_MAX_PHOTO_KB || 5120);
const THRESHOLD = Number(process.env.DUP_THRESHOLD_CONFIRMED || 0.7);
const MAX_CANDIDATES = Number(process.env.DUP_MAX_CANDIDATES || 10);

export function normalizeText(value) {
  return String(value || '')
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function cleanNoteText(value, max = 1000) {
  const cleaned = String(value || '')
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .trim()
    .slice(0, max);
  return cleaned || null;
}

function schemaUpgradeError(error) {
  if (
    error?.code === '42703' ||
    error?.code === '23502' ||
    /custom_room|custom_facility|facility_id|completion_photo_path|completion_note/i.test(
      String(error?.message || ''),
    )
  ) {
    return 'Skema database Supabase belum mutakhir (kolom ruangan "Lainnya" atau bukti penyelesaian belum tersedia). Jalankan pembaruan pada supabase/schema.sql di SQL Editor terlebih dahulu.';
  }
  return error?.message || 'Gagal menyimpan data laporan.';
}

export async function getFacility(id) {
  const { data } = await db
    .from('facilities')
    .select('*, category:facility_categories(*), location:locations(*)')
    .eq('id', id)
    .maybeSingle();
  return data;
}

function facilityLabel(facility) {
  if (!facility) return '-';
  return [facility.name, facility.location?.name, facility.location?.building]
    .filter(Boolean)
    .join(' · ');
}

async function nextTicketNumber() {
  const { data, error } = await db.rpc('next_ticket_no');
  if (!error && data) return data;

  const year = new Date().getFullYear();
  const { count } = await db
    .from('reports')
    .select('id', { count: 'exact', head: true })
    .like('ticket_no', `LPR-${year}-%`);

  let next = (count || 0) + 1;
  for (let i = 0; i < 1000; i += 1) {
    const ticket = `LPR-${year}-${String(next).padStart(6, '0')}`;
    const { data: exists } = await db
      .from('reports')
      .select('id')
      .eq('ticket_no', ticket)
      .maybeSingle();
    if (!exists) return ticket;
    next += 1;
  }

  return `LPR-${year}-${String(Date.now()).slice(-6)}`;
}

async function removePhoto(path) {
  if (!path) return;
  try {
    await db.storage.from(storageBucket).remove([path]);
  } catch {
    // best-effort cleanup
  }
}

async function runDuplicateCheck({
  user,
  facility,
  customRoom = null,
  customFacility = null,
  description,
  excludeReportId = null,
}) {
  let candidateQuery = db
    .from('reports')
    .select('*')
    .filter('status', 'in', '(' + ACTIVE_STATUSES.join(',') + ')')
    .order('created_at', { ascending: false })
    .limit(Math.max(1, MAX_CANDIDATES));

  candidateQuery = facility?.id
    ? candidateQuery.eq('facility_id', facility.id)
    : candidateQuery.is('facility_id', null);

  const { data: candidateRows } = await candidateQuery;

  const candidates = (candidateRows || []).filter(
    (row) => !excludeReportId || row.id !== excludeReportId,
  );

  const candidateIds = candidates.map((row) => row.id);
  const started = Date.now();
  const facilityKey = facility?.id
    ? String(facility.id)
    : `custom:${customRoom || ''}|${customFacility || ''}`;
  const requestHash = createHash('sha256')
    .update(`${user.id}|${facilityKey}|${description}|${excludeReportId || ''}`)
    .digest('hex');

  if (candidates.length === 0) {
    return {
      decision: 'UNIK',
      confidence: 0,
      reason: 'Belum ada laporan aktif pada fasilitas ini.',
      matchedReport: null,
      model: null,
      latencyMs: Date.now() - started,
      aiError: null,
      candidateIds,
      aiStatus: 'dilewati',
      requestHash,
    };
  }

  let ai;
  try {
    ai = await assessDuplicates({
      facilityLabel: facilityLabel(facility),
      description,
      candidates,
    });
  } catch (error) {
    return {
      decision: 'CEK_AI_GAGAL',
      confidence: 0,
      reason: 'Pemeriksaan AI gagal. Laporan tetap disimpan dan akan dicek ulang terjadwal.',
      matchedReport: null,
      model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
      latencyMs: Date.now() - started,
      aiError: String(error.message || error).slice(0, 1000),
      candidateIds,
      aiStatus: 'gagal',
      requestHash,
    };
  }

  const confidence = Math.max(0, Math.min(1, ai.confidence));
  const matched = ai.matchedReportId
    ? candidates.find((row) => String(row.id) === String(ai.matchedReportId))
    : null;

  if (ai.decision === 'unique') {
    return {
      decision: 'UNIK',
      confidence,
      reason: ai.reason || 'Laporan dinilai berbeda oleh AI.',
      matchedReport: null,
      model: ai.model,
      latencyMs: ai.latencyMs,
      aiError: null,
      candidateIds,
      aiStatus: 'selesai',
      requestHash,
    };
  }

  if (!matched) {
    return {
      decision: 'UNIK',
      confidence: 0,
      reason: 'Keluaran AI tidak menunjuk laporan kandidat yang sah, laporan dianggap unik.',
      matchedReport: null,
      model: ai.model,
      latencyMs: ai.latencyMs,
      aiError: 'Keluaran Gemini menyebut id yang bukan kandidat; keluaran diabaikan.',
      candidateIds,
      aiStatus: 'selesai',
      requestHash,
    };
  }

  if (confidence < THRESHOLD) {
    return {
      decision: 'UNIK',
      confidence,
      reason: ai.reason || 'Kemiripan di bawah ambang duplikat.',
      matchedReport: null,
      model: ai.model,
      latencyMs: ai.latencyMs,
      aiError: null,
      candidateIds,
      aiStatus: 'selesai',
      requestHash,
    };
  }

  return {
    decision: 'DUPLIKAT_TERKONFIRMASI',
    confidence,
    reason: ai.reason || 'AI menilai laporan ini membahas kerusakan yang sama.',
    matchedReport: matched,
    model: ai.model,
    latencyMs: ai.latencyMs,
    aiError: null,
    candidateIds,
    aiStatus: 'selesai',
    requestHash,
  };
}

export async function createReport({
  user,
  facilityId,
  customRoom = null,
  customFacilityType = null,
  customFacilityName = null,
  locationDetail,
  description,
  photo,
  idempotencyKey,
}) {
  const isCustom = String(facilityId || '') === '__other__';
  let facility = null;
  let cleanCustomRoom = null;
  let cleanCustomFacility = null;

  if (isCustom) {
    cleanCustomRoom = normalizeText(customRoom);
    assert(cleanCustomRoom.length > 0, 'Nama ruangan / lokasi wajib diisi.');
    assert(cleanCustomRoom.length <= 120, 'Nama ruangan / lokasi maksimal 120 karakter.');

    const rawType = normalizeText(customFacilityType);
    assert(rawType.length > 0, 'Jenis fasilitas wajib dipilih.');

    if (rawType === '__custom_facility__') {
      cleanCustomFacility = normalizeText(customFacilityName);
      assert(cleanCustomFacility.length > 0, 'Nama fasilitas wajib diisi.');
      assert(cleanCustomFacility.length <= 150, 'Nama fasilitas maksimal 150 karakter.');
    } else {
      cleanCustomFacility = rawType.slice(0, 150);
    }

    facility = buildVirtualFacility(cleanCustomFacility, cleanCustomRoom);
  } else {
    facility = await getFacility(facilityId);
    assert(facility && facility.is_active, 'Fasilitas tidak ditemukan atau sudah dinonaktifkan.');
  }

  const key = /^[0-9a-f-]{36}$/i.test(String(idempotencyKey || ''))
    ? idempotencyKey
    : randomUUID();

  const { data: existing } = await db
    .from('reports')
    .select('*')
    .eq('reporter_id', user.id)
    .eq('idempotency_key', key)
    .maybeSingle();

  if (existing) return { outcome: 'created', report: existing, idempotent: true };

  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count } = await db
    .from('reports')
    .select('id', { count: 'exact', head: true })
    .eq('reporter_id', user.id)
    .gte('created_at', oneHourAgo);

  assert(
    (count || 0) < RATE_LIMIT,
    `Batas ${RATE_LIMIT} laporan per jam tercapai. Silakan coba lagi nanti.`,
  );

  const cleanDescription = normalizeText(description);
  const cleanLocation = normalizeText(locationDetail);
  assert(cleanLocation.length > 0, 'Detail lokasi wajib diisi.');
  assert(cleanDescription.length > 0, 'Deskripsi kerusakan wajib diisi.');

  assert(photo && typeof photo.arrayBuffer === 'function' && photo.size > 0, 'Foto bukti wajib diunggah.');
  assert(photo.size <= MAX_PHOTO_KB * 1024, `Ukuran foto maksimal ${MAX_PHOTO_KB / 1024} MB.`);
  assert(
    ['image/jpeg', 'image/png', 'image/webp'].includes(photo.type),
    'Foto harus berformat JPG, PNG, atau WEBP.',
  );

  const extension = (String(photo.name || 'jpg').split('.').pop() || 'jpg')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '') || 'jpg';
  const now = new Date();
  const path = `reports/${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}/${randomUUID()}.${extension}`;

  const buffer = Buffer.from(await photo.arrayBuffer());
  const photoHash = createHash('sha256').update(buffer).digest('hex');
  const { error: uploadError } = await db.storage
    .from(storageBucket)
    .upload(path, buffer, { contentType: photo.type, upsert: false });

  assert(!uploadError, `Foto gagal diunggah: ${uploadError?.message || 'coba lagi.'}`);

  const check = await runDuplicateCheck({
    user,
    facility,
    customRoom: cleanCustomRoom,
    customFacility: cleanCustomFacility,
    description: cleanDescription,
  });

  const { data: checkRow, error: checkError } = await db
    .from('duplicate_checks')
    .insert({
      report_id: null,
      user_id: user.id,
      facility_id: facility.id || null,
      custom_room: cleanCustomRoom,
      custom_facility: cleanCustomFacility,
      matched_report_id: check.matchedReport?.id || null,
      candidate_ids: check.candidateIds,
      decision: check.decision,
      confidence: check.confidence,
      reason: check.reason,
      model: check.model,
      latency_ms: check.latencyMs,
      request_hash: check.requestHash,
      ai_error: check.aiError,
      created_at: new Date().toISOString(),
    })
    .select('*')
    .single();

  if (checkError) {
    await removePhoto(path);
    throw new Error(schemaUpgradeError(checkError));
  }

  if (check.decision === 'DUPLIKAT_TERKONFIRMASI') {
    await removePhoto(path);

    const parent = check.matchedReport;
    if (parent) {
      await createNotification({
        userId: user.id,
        type: 'duplicate_detected',
        title: `Laporan serupa sudah ada: ${parent.ticket_no}`,
        body: 'Laporan Anda tidak dibuat karena sudah ada laporan aktif yang membahas kerusakan yang sama. Anda dapat memantau laporan tersebut dan meminta notifikasi saat selesai.',
        reportId: parent.id,
        status: 'sent',
      });
    }

    return {
      outcome: 'duplicate',
      checkId: checkRow.id,
      parentId: parent?.id || null,
      parentTicket: parent?.ticket_no || null,
    };
  }

  const ticketNo = await nextTicketNumber();
  const { data: report, error: insertError } = await db
    .from('reports')
    .insert({
      ticket_no: ticketNo,
      reporter_id: user.id,
      facility_id: facility.id || null,
      custom_room: cleanCustomRoom,
      custom_facility: cleanCustomFacility,
      priority_id: null,
      location_detail: cleanLocation,
      description: cleanDescription,
      photo_path: path,
      photo_sha256: photoHash,
      status: 'pending',
      idempotency_key: key,
      ai_check_status: check.aiStatus,
      ai_retry_count: 0,
      needs_review: false,
      suspected_parent_id: null,
      created_at: new Date().toISOString(),
    })
    .select('*')
    .single();

  if (insertError) {
    await removePhoto(path);
    throw new Error(schemaUpgradeError(insertError));
  }

  await db.from('duplicate_checks').update({ report_id: report.id }).eq('id', checkRow.id);

  await db.from('report_status_logs').insert({
    report_id: report.id,
    changed_by: user.id,
    from_status: null,
    to_status: 'pending',
    note: 'Laporan dibuat.',
    created_at: new Date().toISOString(),
  });

  await createNotification({
    userId: user.id,
    type: 'report_created',
    title: `Laporan ${report.ticket_no} berhasil dibuat`,
    body: 'Laporan Anda sudah masuk antrean Petugas Sarpras. Pantau progres melalui halaman detail laporan.',
    reportId: report.id,
    status: 'sent',
  });

  await notifyRole('sarpras', {
    type: 'report_new',
    title: 'Laporan baru masuk',
    body: `Laporan baru ${report.ticket_no} masuk pada fasilitas ${facility.name} · ${facility.location?.name || '-'}.`,
    reportId: report.id,
  });

  return { outcome: 'created', report };
}

export async function addSupporter(reportId, user, note = null) {
  const { data: report } = await db.from('reports').select('*').eq('id', reportId).maybeSingle();
  assert(report, 'Laporan tidak ditemukan.');
  assert(ACTIVE_STATUSES.includes(report.status), `Laporan induk sudah ${STATUSES[report.status]?.label || report.status}. Silakan buat laporan baru bila kerusakan masih terjadi.`);
  assert(report.reporter_id !== user.id, 'Anda adalah pelapor asli laporan ini.');

  const { data: existing } = await db
    .from('report_supporters')
    .select('id')
    .eq('report_id', reportId)
    .eq('user_id', user.id)
    .maybeSingle();

  if (existing) return false;

  await db.from('report_supporters').insert({
    report_id: reportId,
    user_id: user.id,
    note: note ? String(note).slice(0, 500) : null,
    created_at: new Date().toISOString(),
  });

  await createNotification({
    userId: report.reporter_id,
    type: 'new_supporter',
    title: `Pendukung baru pada ${report.ticket_no}`,
    body: `${user.name} juga mengalami kerusakan ini dan menjadi pendukung laporan Anda.`,
    reportId: report.id,
    status: 'sent',
  });

  return true;
}

export async function subscribeReport(reportId, user) {
  const { data: report } = await db.from('reports').select('*').eq('id', reportId).maybeSingle();
  assert(report, 'Laporan tidak ditemukan.');
  assert(ACTIVE_STATUSES.includes(report.status), 'Laporan ini sudah selesai. Pantauan notifikasi hanya tersedia untuk laporan aktif.');
  assert(report.reporter_id !== user.id, 'Anda adalah pelapor laporan ini dan otomatis menerima notifikasi status.');

  const { data: existing } = await db
    .from('report_subscriptions')
    .select('id')
    .eq('report_id', reportId)
    .eq('user_id', user.id)
    .maybeSingle();

  if (existing) return false;

  await db.from('report_subscriptions').insert({
    report_id: reportId,
    user_id: user.id,
    created_at: new Date().toISOString(),
  });

  await createNotification({
    userId: user.id,
    type: 'watch_confirmed',
    title: `Pemantauan ${report.ticket_no} aktif`,
    body: `Kami akan memberi tahu Anda saat laporan ${report.ticket_no} selesai ditangani.`,
    reportId: report.id,
    status: 'sent',
  });

  return true;
}

export async function isSubscribed(reportId, userId) {
  const { data } = await db
    .from('report_subscriptions')
    .select('id')
    .eq('report_id', reportId)
    .eq('user_id', userId)
    .maybeSingle();
  return Boolean(data);
}

export async function assignPriority(reportId, priorityId, actor) {
  const [{ data: report }, { data: priority }] = await Promise.all([
    db.from('reports').select('*').eq('id', reportId).maybeSingle(),
    db.from('priorities').select('*').eq('id', priorityId).maybeSingle(),
  ]);

  assert(report, 'Laporan tidak ditemukan.');
  assert(priority, 'Prioritas tidak ditemukan.');
  assert(report.status === 'pending', 'Prioritas hanya dapat ditetapkan saat laporan berstatus Pending.');

  await db.from('reports').update({ priority_id: priority.id }).eq('id', report.id);

  await db.from('report_status_logs').insert({
    report_id: report.id,
    changed_by: actor.id,
    from_status: report.status,
    to_status: report.status,
    note: `Prioritas ditetapkan: ${priority.name}.`,
    created_at: new Date().toISOString(),
  });

  await createNotification({
    userId: report.reporter_id,
    type: 'priority_assigned',
    title: `Prioritas ${report.ticket_no} ditetapkan`,
    body: `Petugas Sarpras menetapkan prioritas ${priority.name} untuk laporan Anda.`,
    reportId: report.id,
    status: 'sent',
  });
}

export async function updateStatus(
  reportId,
  nextStatus,
  actor,
  note = null,
  completionPhoto = null,
) {
  const { data: report } = await db.from('reports').select('*').eq('id', reportId).maybeSingle();
  assert(report, 'Laporan tidak ditemukan.');

  assert(nextStatus !== 'digabung', 'Status Digabung hanya dapat dicapai melalui peninjauan duplikat.');
  assert(
    !(report.status === 'selesai' && nextStatus === 'closed'),
    'Status Closed ditetapkan otomatis setelah pelapor asli mengirim feedback.',
  );
  assert(
    (NEXT_STATUSES[report.status] || []).includes(nextStatus),
    `Perubahan status dari ${STATUSES[report.status]?.label || report.status} ke ${STATUSES[nextStatus]?.label || nextStatus} tidak sah.`,
  );

  if (nextStatus === 'diproses') {
    assert(!report.needs_review, 'Tinjau dugaan duplikat terlebih dahulu sebelum memproses laporan.');
    assert(report.priority_id, 'Tetapkan prioritas terlebih dahulu sebelum memproses laporan.');
  }

  const cleanNote = cleanNoteText(note, 1000);
  const attributes = { status: nextStatus };
  let completionPath = null;

  if (nextStatus === 'selesai') {
    assert(cleanNote, 'Catatan petugas wajib diisi saat menyelesaikan laporan.');
    assert(
      completionPhoto && typeof completionPhoto.arrayBuffer === 'function' && completionPhoto.size > 0,
      'Foto bukti penyelesaian wajib diunggah saat menyelesaikan laporan.',
    );
    assert(
      completionPhoto.size <= MAX_PHOTO_KB * 1024,
      `Ukuran foto bukti penyelesaian maksimal ${MAX_PHOTO_KB / 1024} MB.`,
    );
    assert(
      ['image/jpeg', 'image/png', 'image/webp'].includes(completionPhoto.type),
      'Foto bukti penyelesaian harus berformat JPG, PNG, atau WEBP.',
    );

    const extension =
      (String(completionPhoto.name || 'jpg').split('.').pop() || 'jpg')
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '') || 'jpg';
    const now = new Date();
    completionPath = `completions/${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}/${randomUUID()}.${extension}`;

    const buffer = Buffer.from(await completionPhoto.arrayBuffer());
    const { error: uploadError } = await db.storage
      .from(storageBucket)
      .upload(completionPath, buffer, { contentType: completionPhoto.type, upsert: false });

    assert(
      !uploadError,
      `Foto bukti penyelesaian gagal diunggah: ${uploadError?.message || 'coba lagi.'}`,
    );

    attributes.completed_at = new Date().toISOString();
    attributes.completion_photo_path = completionPath;
    attributes.completion_note = cleanNote;
  }

  const { error: updateError } = await db.from('reports').update(attributes).eq('id', report.id);
  if (updateError) {
    await removePhoto(completionPath);
    throw new Error(schemaUpgradeError(updateError));
  }

  await db.from('report_status_logs').insert({
    report_id: report.id,
    changed_by: actor.id,
    from_status: report.status,
    to_status: nextStatus,
    note: cleanNote,
    created_at: new Date().toISOString(),
  });

  const updated = { ...report, ...attributes };
  await notifyStatusChanged(updated, report.status, nextStatus, actor.id);

  if (nextStatus === 'selesai') await notifyWatchers(updated);

  return updated;
}

export async function mergeDuplicate(reportId, actor, note = null) {
  const { data: report } = await db.from('reports').select('*').eq('id', reportId).maybeSingle();
  assert(report, 'Laporan tidak ditemukan.');
  assert(report.needs_review && report.suspected_parent_id, 'Laporan ini tidak sedang menunggu tinjauan duplikat.');
  assert(report.status === 'pending', 'Hanya laporan berstatus Pending yang dapat digabungkan.');

  const { data: parent } = await db
    .from('reports')
    .select('*')
    .eq('id', report.suspected_parent_id)
    .maybeSingle();

  assert(parent && ACTIVE_STATUSES.includes(parent.status), 'Laporan induk sudah tidak aktif. Opsi Gabungkan dinonaktifkan.');

  await db
    .from('reports')
    .update({
      status: 'digabung',
      parent_id: parent.id,
      needs_review: false,
      reviewed_by: actor.id,
      reviewed_at: new Date().toISOString(),
    })
    .eq('id', report.id);

  if (parent.reporter_id !== report.reporter_id) {
    const { data: existing } = await db
      .from('report_supporters')
      .select('id')
      .eq('report_id', parent.id)
      .eq('user_id', report.reporter_id)
      .maybeSingle();

    if (!existing) {
      await db.from('report_supporters').insert({
        report_id: parent.id,
        user_id: report.reporter_id,
        note: `Pelapor laporan ${report.ticket_no} yang digabung.`,
        created_at: new Date().toISOString(),
      });
    }
  }

  await db.from('report_status_logs').insert({
    report_id: report.id,
    changed_by: actor.id,
    from_status: 'pending',
    to_status: 'digabung',
    note: note ? String(note).slice(0, 1000) : `Digabung ke laporan induk ${parent.ticket_no}.`,
    created_at: new Date().toISOString(),
  });

  await createNotification({
    userId: report.reporter_id,
    type: 'report_merged',
    title: `Laporan ${report.ticket_no} digabung`,
    body: `Laporan Anda ditautkan ke laporan induk ${parent.ticket_no}. Anda tercatat sebagai pendukung dan tetap menerima notifikasi progres.`,
    reportId: report.id,
    status: 'sent',
  });

  await createNotification({
    userId: parent.reporter_id,
    type: 'duplicate_merged_into_you',
    title: `Pendukung baru pada ${parent.ticket_no}`,
    body: `Laporan ${report.ticket_no} digabung ke laporan Anda. Jumlah pendukung bertambah.`,
    reportId: parent.id,
    status: 'sent',
  });
}

export async function rejectDuplicate(reportId, actor, note = null) {
  const { data: report } = await db.from('reports').select('*').eq('id', reportId).maybeSingle();
  assert(report, 'Laporan tidak ditemukan.');
  assert(report.needs_review, 'Laporan ini tidak sedang menunggu tinjauan duplikat.');

  await db
    .from('reports')
    .update({
      needs_review: false,
      suspected_parent_id: null,
      reviewed_by: actor.id,
      reviewed_at: new Date().toISOString(),
    })
    .eq('id', report.id);

  await db.from('report_status_logs').insert({
    report_id: report.id,
    changed_by: actor.id,
    from_status: report.status,
    to_status: report.status,
    note: note ? String(note).slice(0, 1000) : 'Dinyatakan bukan duplikat oleh Petugas Sarpras.',
    created_at: new Date().toISOString(),
  });

  await createNotification({
    userId: report.reporter_id,
    type: 'duplicate_rejected',
    title: `Laporan ${report.ticket_no} bukan duplikat`,
    body: 'Petugas Sarpras menyatakan laporan Anda bukan duplikat. Laporan lanjut diproses seperti biasa.',
    reportId: report.id,
    status: 'sent',
  });
}

export async function submitFeedback(reportId, user, rating, review = null) {
  const value = Number(rating);
  assert(Number.isInteger(value) && value >= 1 && value <= 5, 'Rating harus bernilai 1 sampai 5.');

  const { data: report } = await db.from('reports').select('*').eq('id', reportId).maybeSingle();
  assert(report, 'Laporan tidak ditemukan.');
  assert(report.reporter_id === user.id, 'Hanya pelapor asli yang dapat memberi feedback.');
  assert(report.status === 'selesai', 'Feedback hanya dapat dikirim saat laporan berstatus Selesai.');

  const { data: existing } = await db
    .from('feedback')
    .select('id')
    .eq('report_id', report.id)
    .maybeSingle();
  assert(!existing, 'Feedback untuk laporan ini sudah pernah dikirim.');

  await db.from('feedback').insert({
    report_id: report.id,
    user_id: user.id,
    rating: value,
    review: review ? String(review).slice(0, 2000) : null,
    created_at: new Date().toISOString(),
  });

  await db.from('reports').update({ status: 'closed' }).eq('id', report.id);

  await db.from('report_status_logs').insert({
    report_id: report.id,
    changed_by: user.id,
    from_status: 'selesai',
    to_status: 'closed',
    note: `Feedback diterima dengan rating ${value}/5.`,
    created_at: new Date().toISOString(),
  });

  await createNotification({
    userId: report.reporter_id,
    type: 'report_closed',
    title: `Laporan ${report.ticket_no} ditutup`,
    body: 'Terima kasih, feedback Anda sudah tersimpan dan laporan ditutup.',
    reportId: report.id,
    status: 'sent',
  });
}

export async function recheckFailedChecks(limit = 5) {
  const { data: reports } = await db
    .from('reports')
    .select('*')
    .eq('status', 'pending')
    .eq('ai_check_status', 'gagal')
    .lt('ai_retry_count', 3)
    .order('created_at')
    .limit(limit);

  let rechecked = 0;
  let flagged = 0;

  for (const report of reports || []) {
    const facility = report.facility_id
      ? await getFacility(report.facility_id)
      : buildVirtualFacility(report.custom_facility, report.custom_room);
    if (!facility) continue;

    const check = await runDuplicateCheck({
      user: { id: report.reporter_id },
      facility,
      customRoom: report.custom_room || null,
      customFacility: report.custom_facility || null,
      description: report.description,
      excludeReportId: report.id,
    });

    const { data: inserted } = await db
      .from('duplicate_checks')
      .insert({
        report_id: report.id,
        user_id: report.reporter_id,
        facility_id: report.facility_id || null,
        custom_room: report.custom_room || null,
        custom_facility: report.custom_facility || null,
        matched_report_id: check.matchedReport?.id || null,
        candidate_ids: check.candidateIds,
        decision: check.decision,
        confidence: check.confidence,
        reason: check.reason,
        model: check.model,
        latency_ms: check.latencyMs,
        request_hash: check.requestHash,
        ai_error: check.aiError,
        created_at: new Date().toISOString(),
      })
      .select('id')
      .single();

    const needsReview =
      check.decision === 'DUPLIKAT_TERKONFIRMASI' ||
      (inserted && check.decision === 'DUPLIKAT_DUGAAN');

    await db
      .from('reports')
      .update({
        ai_check_status: check.decision === 'CEK_AI_GAGAL' ? 'gagal' : 'selesai',
        ai_retry_count: (report.ai_retry_count || 0) + 1,
        needs_review: needsReview,
        suspected_parent_id: needsReview
          ? check.matchedReport?.id || report.suspected_parent_id
          : report.suspected_parent_id,
      })
      .eq('id', report.id);

    if (needsReview) {
      flagged += 1;
      await notifyRole('sarpras', {
        type: 'report_needs_review',
        title: 'Cek ulang AI menemukan dugaan duplikat',
        body: `Laporan ${report.ticket_no} perlu ditinjau setelah cek ulang AI.`,
        reportId: report.id,
      });
    }

    rechecked += 1;
  }

  return { rechecked, flagged };
}

export async function cleanupPendingPhotos() {
  try {
    const { data } = await db.storage.from(storageBucket).list('pending', { limit: 100 });
    const cutoff = Date.now() - 24 * 60 * 60 * 1000;
    let deleted = 0;

    for (const item of data || []) {
      const created = item.created_at ? new Date(item.created_at).getTime() : 0;
      if (created && created < cutoff) {
        await db.storage.from(storageBucket).remove([`pending/${item.name}`]);
        deleted += 1;
      }
    }

    return deleted;
  } catch {
    return 0;
  }
}
