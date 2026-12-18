import Link from 'next/link';
import { notFound } from 'next/navigation';
import PageShell from '@/components/PageShell';
import Icon from '@/components/Icon';
import StatusBadge from '@/components/StatusBadge';
import ResultBadge from '@/components/ResultBadge';
import SarprasStatusForm from '@/components/SarprasStatusForm';
import { requireUser } from '@/lib/auth';
import { getPriorities, getReportBundle, getReportById } from '@/lib/data';
import { AI_STATUSES, NEXT_STATUSES, statusLabel } from '@/lib/constants';
import { formatLongDateTime, initials, percent } from '@/lib/format';
import { priorityAction } from '@/app/actions/sarpras';

export const metadata = { title: 'Kelola Laporan' };

export default async function SarprasReportDetail({ params, searchParams }) {
  await requireUser('sarpras');
  const { id } = await params;
  const query = (await searchParams) || {};

  const base = await getReportById(id);
  if (!base) notFound();

  const [report, priorities] = await Promise.all([getReportBundle(base), getPriorities()]);
  const nextStatuses = NEXT_STATUSES[report.status] || [];
  const nextStatusOptions = nextStatuses
    .filter((status) => status !== 'digabung')
    .map((status) => ({ value: status, label: statusLabel(status) }));
  const maxPhotoMb = Math.round((Number(process.env.REPORT_MAX_PHOTO_KB || 5120) / 1024) * 10) / 10;
  const completionLog =
    [...report.statusLogs].reverse().find((log) => log.to_status === 'selesai') || null;
  const processingLog =
    [...report.statusLogs]
      .reverse()
      .find((log) => log.to_status === 'diproses' && log.note) || null;

  return (
    <PageShell
      title="Kelola Laporan"
      subtitle={`${report.ticket_no} · ${report.facility?.name || '-'} · ${report.facility?.location?.name || '-'}`}
      success={query.success}
      error={query.error}
      actions={
        <>
          {report.needs_review && (
            <Link href={`/sarpras/review/${report.id}`} className="btn-warning btn-sm">
              <Icon name="shield" className="h-4 w-4" /> Tinjau Duplikat
            </Link>
          )}
          <Link href="/sarpras/reports" className="btn-secondary btn-sm">
            <Icon name="arrow-left" className="h-4 w-4" /> Kembali
          </Link>
        </>
      }
    >
      <div className="grid gap-6 xl:grid-cols-[1.65fr_1fr]">
        <div className="space-y-6">
          <div className="card overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/api/photo/${report.id}`}
              alt={`Foto bukti ${report.ticket_no}`}
              className="max-h-[24rem] w-full object-cover"
            />
            <div className="card-body space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-indigo-50 px-3 py-1 font-mono text-xs font-bold text-indigo-700">
                  {report.ticket_no}
                </span>
                <StatusBadge status={report.status} />
                {report.priority && (
                  <span className="badge bg-slate-100 text-slate-700 ring-slate-200">
                    Prioritas {report.priority.name}
                  </span>
                )}
              </div>

              <div>
                <h2 className="text-lg font-bold text-slate-900">{report.facility?.name}</h2>
                <p className="text-sm text-slate-500">
                  {[
                    report.facility?.location?.name,
                    report.facility?.location?.building,
                    report.facility?.category?.name,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  Deskripsi
                </h3>
                <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                  {report.description}
                </p>
              </div>

              {report.status === 'diproses' && processingLog?.note && (
                <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-blue-700">
                    Catatan petugas
                  </p>
                  <p className="mt-1.5 whitespace-pre-line text-sm text-slate-700">
                    {processingLog.note}
                  </p>
                  <p className="mt-1.5 text-[11px] text-slate-500">
                    {formatLongDateTime(processingLog.created_at)}
                    {processingLog.actor?.name ? ` · oleh ${processingLog.actor.name}` : ''}
                  </p>
                </div>
              )}

              <dl className="grid gap-4 sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Detail lokasi
                  </dt>
                  <dd className="mt-0.5 text-sm text-slate-700">{report.location_detail}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Pelapor
                  </dt>
                  <dd className="mt-0.5 text-sm text-slate-700">
                    {report.reporter?.name}{' '}
                    <span className="text-xs text-slate-400">@ {report.reporter?.username}</span>
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Dibuat
                  </dt>
                  <dd className="mt-0.5 text-sm text-slate-700">
                    {formatLongDateTime(report.created_at)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Selesai
                  </dt>
                  <dd className="mt-0.5 text-sm text-slate-700">
                    {report.completed_at ? formatLongDateTime(report.completed_at) : '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Cek AI
                  </dt>
                  <dd className="mt-0.5 text-sm text-slate-700">
                    {AI_STATUSES[report.ai_check_status] || '—'}{' '}
                    <span className="text-xs text-slate-400">
                      ({report.ai_retry_count} percobaan ulang)
                    </span>
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Pendukung
                  </dt>
                  <dd className="mt-0.5 text-sm text-slate-700">
                    {report.supporters.length} orang
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          {(report.completion_photo_path || report.completion_note) && (
            <div className="card overflow-hidden">
              <div className="card-header">
                <div className="flex items-center gap-2">
                  <h2 className="font-semibold text-slate-900">
                    Bukti penyelesaian &amp; catatan petugas
                  </h2>
                  <span className="badge border-emerald-200 bg-emerald-100 text-emerald-800">
                    Selesai
                  </span>
                </div>
                {report.completed_at && (
                  <span className="text-xs text-slate-400">
                    {formatLongDateTime(report.completed_at)}
                  </span>
                )}
              </div>
              <div className="card-body space-y-4">
                {report.completion_photo_path && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={`/api/photo/${report.id}?type=completion`}
                    alt={`Foto bukti penyelesaian ${report.ticket_no}`}
                    className="max-h-[24rem] w-full rounded-xl border border-slate-200 object-cover"
                  />
                )}
                {report.completion_note && (
                  <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/60 p-4">
                    <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">
                      Catatan petugas
                    </p>
                    <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                      {report.completion_note}
                    </p>
                    {completionLog?.actor?.name && (
                      <p className="mt-2 text-[11px] text-slate-500">
                        oleh {completionLog.actor.name}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="card">
            <div className="card-header">
              <h2 className="font-semibold text-slate-900">Riwayat status</h2>
            </div>
            <div className="card-body">
              <ol className="relative space-y-5 border-l border-slate-200 pl-6">
                {report.statusLogs.map((log) => (
                  <li key={log.id} className="relative">
                    <span className="absolute -left-[1.9rem] top-1 grid h-6 w-6 place-items-center rounded-full bg-white ring-2 ring-indigo-200">
                      <span className="h-2 w-2 rounded-full bg-indigo-500" />
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      {log.from_status && (
                        <>
                          <span className="text-xs font-semibold text-slate-400">
                            {statusLabel(log.from_status)}
                          </span>
                          <Icon name="arrow-right" className="h-3 w-3 text-slate-300" />
                        </>
                      )}
                      <span className="text-sm font-bold text-slate-800">
                        {statusLabel(log.to_status)}
                      </span>
                      <span className="text-xs text-slate-400">
                        {formatLongDateTime(log.created_at)}
                      </span>
                    </div>
                    {log.note && <p className="mt-1 text-sm text-slate-600">{log.note}</p>}
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      oleh {log.actor?.name || 'Sistem'}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          {report.mergedReports.length > 0 && (
            <div className="card">
              <div className="card-header">
                <h2 className="font-semibold text-slate-900">Laporan yang digabung ke sini</h2>
                <span className="badge bg-purple-100 text-purple-700 ring-purple-200">
                  {report.mergedReports.length}
                </span>
              </div>
              <ul className="divide-y divide-slate-100">
                {report.mergedReports.map((merged) => (
                  <li
                    key={merged.id}
                    className="flex flex-wrap items-center gap-2 px-5 py-3 text-sm"
                  >
                    <span className="font-mono text-xs font-bold text-purple-600">
                      {merged.ticket_no}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-slate-600">
                      {merged.description}
                    </span>
                    <Link href={`/sarpras/reports/${merged.id}`} className="btn-ghost btn-sm">
                      Lihat
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <aside className="space-y-6">
          <div className="card">
            <div className="card-header">
              <h2 className="font-semibold text-slate-900">Tindakan</h2>
            </div>
            <div className="card-body space-y-5">
              {report.status === 'pending' && !report.needs_review && (
                <form action={priorityAction} className="space-y-2">
                  <input type="hidden" name="report_id" value={report.id} />
                  <label htmlFor="priority_id" className="label">
                    Tetapkan prioritas
                  </label>
                  <select
                    id="priority_id"
                    name="priority_id"
                    className="input"
                    required
                    defaultValue={report.priority_id || ''}
                  >
                    <option value="">Pilih prioritas…</option>
                    {priorities.map((priority) => (
                      <option key={priority.id} value={priority.id}>
                        {priority.name}
                      </option>
                    ))}
                  </select>
                  <button type="submit" className="btn-secondary w-full">
                    Simpan Prioritas
                  </button>
                </form>
              )}

              {nextStatusOptions.length > 0 ? (
                <SarprasStatusForm
                  reportId={report.id}
                  currentStatus={report.status}
                  nextStatuses={nextStatusOptions}
                  maxPhotoMb={maxPhotoMb}
                />
              ) : (
                <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-500">
                  Tidak ada transisi status yang tersedia untuk status saat ini.
                </p>
              )}

              {report.status === 'pending' && (
                <p className="text-xs text-slate-400">
                  Status Pending hanya dapat berubah ke Diproses setelah prioritas ditetapkan dan
                  tinjauan duplikat selesai.
                </p>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="font-semibold text-slate-900">Pendukung</h2>
              <span className="badge bg-slate-100 text-slate-700 ring-slate-200">
                {report.supporters.length}
              </span>
            </div>
            <div className="card-body">
              {report.supporters.length === 0 ? (
                <p className="text-sm text-slate-500">Belum ada pendukung.</p>
              ) : (
                <ul className="space-y-3">
                  {report.supporters.map((supporter) => (
                    <li key={supporter.id} className="flex items-start gap-3">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-slate-100 text-[10px] font-bold text-slate-600">
                        {initials(supporter.user?.name)}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-700">
                          {supporter.user?.name}
                        </p>
                        {supporter.note && (
                          <p className="text-xs text-slate-500">{supporter.note}</p>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {report.feedback && (
            <div className="card">
              <div className="card-header">
                <h2 className="font-semibold text-slate-900">Feedback pelapor</h2>
              </div>
              <div className="card-body">
                <div className="flex items-center gap-1 text-amber-400">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Icon
                      key={i}
                      name="star"
                      className={`h-5 w-5 ${
                        i <= report.feedback.rating ? 'fill-current' : 'text-slate-300'
                      }`}
                    />
                  ))}
                  <span className="ml-2 text-sm font-bold text-slate-700">
                    {report.feedback.rating}/5
                  </span>
                </div>
                {report.feedback.review && (
                  <p className="mt-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
                    “{report.feedback.review}”
                  </p>
                )}
              </div>
            </div>
          )}

          {report.duplicateChecks.length > 0 && (
            <div className="card">
              <div className="card-header">
                <h2 className="font-semibold text-slate-900">Pemeriksaan duplikat</h2>
              </div>
              <div className="card-body space-y-3">
                {report.duplicateChecks.map((check) => (
                  <div key={check.id} className="rounded-xl border border-slate-200 p-3">
                    <ResultBadge decision={check.decision} />
                    <p className="mt-2 text-xs text-slate-600">{check.reason}</p>
                    <p className="mt-1 text-[11px] text-slate-400">
                      {percent(check.confidence)} · {check.model || 'tanpa model'} ·{' '}
                      {check.latency_ms} ms · {formatLongDateTime(check.created_at)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </PageShell>
  );
}
