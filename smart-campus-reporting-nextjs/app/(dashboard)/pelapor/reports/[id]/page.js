import Link from 'next/link';
import { notFound } from 'next/navigation';
import PageShell from '@/components/PageShell';
import Icon from '@/components/Icon';
import StatusBadge from '@/components/StatusBadge';
import ResultBadge from '@/components/ResultBadge';
import { requireUser } from '@/lib/auth';
import { getReportBundle, getReportById } from '@/lib/data';
import { db } from '@/lib/supabase';
import { AI_STATUSES } from '@/lib/constants';
import { formatLongDateTime, initials, percent } from '@/lib/format';
import { feedbackAction, supportReportAction } from '@/app/actions/reports';

export const metadata = { title: 'Detail Laporan' };

export default async function PelaporReportDetail({ params, searchParams }) {
  const user = await requireUser('pelapor');
  const { id } = await params;
  const query = (await searchParams) || {};

  const base = await getReportById(id);
  if (!base) notFound();

  const isOwner = base.reporter_id === user.id;
  const { data: supportRow } = await db
    .from('report_supporters')
    .select('id')
    .eq('report_id', base.id)
    .eq('user_id', user.id)
    .maybeSingle();

  const isSupporter = Boolean(supportRow);
  if (!isOwner && !isSupporter) notFound();

  const report = await getReportBundle(base);
  const active = ['pending', 'diproses'].includes(report.status);
  const canSupport = !isOwner && active && !isSupporter;
  const canFeedback = isOwner && report.status === 'selesai' && !report.feedback;
  const completionLog =
    [...report.statusLogs].reverse().find((log) => log.to_status === 'selesai') || null;
  const processingLog =
    [...report.statusLogs]
      .reverse()
      .find((log) => log.to_status === 'diproses' && log.note) || null;

  return (
    <PageShell
      title="Detail Laporan"
      subtitle={`${report.ticket_no} · ${report.facility?.name || '-'}`}
      success={query.success}
      error={query.error}
      actions={
        <Link href="/pelapor/reports" className="btn-secondary btn-sm">
          <Icon name="arrow-left" className="h-4 w-4" /> Daftar Laporan
        </Link>
      }
    >
      <div className="grid gap-6 xl:grid-cols-[1.65fr_1fr]">
        <div className="space-y-6">
          <div className="card overflow-hidden">
            <div className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/photo/${report.id}`}
                alt={`Foto bukti ${report.ticket_no}`}
                className="max-h-[26rem] w-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 to-transparent p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-white/15 px-3 py-1 font-mono text-xs font-bold text-white backdrop-blur">
                    {report.ticket_no}
                  </span>
                  <StatusBadge status={report.status} />
                  {report.needs_review && (
                    <span className="badge bg-amber-400/90 text-amber-950 ring-amber-300">
                      Perlu tinjauan
                    </span>
                  )}
                </div>
                <h2 className="mt-2 text-xl font-black text-white">{report.facility?.name}</h2>
                <p className="text-sm text-slate-200">
                  {[report.facility?.location?.name, report.facility?.location?.building]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
            </div>

            <div className="card-body space-y-5">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  Deskripsi kerusakan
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
                    Kategori
                  </dt>
                  <dd className="mt-0.5 text-sm text-slate-700">
                    {report.facility?.category?.name || '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Prioritas
                  </dt>
                  <dd className="mt-0.5 text-sm text-slate-700">
                    {report.priority?.name || 'Belum ditetapkan'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Dilaporkan
                  </dt>
                  <dd className="mt-0.5 text-sm text-slate-700">
                    {formatLongDateTime(report.created_at)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Pelapor
                  </dt>
                  <dd className="mt-0.5 text-sm text-slate-700">
                    {isOwner ? 'Anda' : report.reporter?.name || '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Pemeriksaan AI
                  </dt>
                  <dd className="mt-0.5 text-sm text-slate-700">
                    {AI_STATUSES[report.ai_check_status] || '—'}
                  </dd>
                </div>
                {report.parent && (
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Laporan induk
                    </dt>
                    <dd className="mt-0.5 text-sm">
                      <Link
                        href={`/pelapor/reports/${report.parent.id}`}
                        className="font-semibold text-indigo-600 hover:underline"
                      >
                        {report.parent.ticket_no}
                      </Link>
                    </dd>
                  </div>
                )}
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
              <span className="text-xs text-slate-400">
                {report.statusLogs.length} catatan
              </span>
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
                            {log.from_status === 'pending'
                              ? 'Pending'
                              : log.from_status === 'diproses'
                                ? 'Diproses'
                                : log.from_status === 'selesai'
                                  ? 'Selesai'
                                  : log.from_status === 'closed'
                                    ? 'Closed'
                                    : 'Digabung'}
                          </span>
                          <Icon name="arrow-right" className="h-3 w-3 text-slate-300" />
                        </>
                      )}
                      <span className="text-sm font-bold text-slate-800">
                        {log.to_status === 'pending'
                          ? 'Pending'
                          : log.to_status === 'diproses'
                            ? 'Diproses'
                            : log.to_status === 'selesai'
                              ? 'Selesai'
                              : log.to_status === 'closed'
                                ? 'Closed'
                                : 'Digabung'}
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
        </div>

        <aside className="space-y-6">
          <div className="card">
            <div className="card-header">
              <h2 className="font-semibold text-slate-900">Pendukung</h2>
              <span className="badge bg-slate-100 text-slate-700 ring-slate-200">
                {report.supporters.length}
              </span>
            </div>
            <div className="card-body">
              {report.supporters.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Belum ada pendukung lain. Pendukung tercatat saat pelapor lain mengalami
                  kerusakan yang sama.
                </p>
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

              {isOwner ? (
                <p className="mt-4 rounded-xl bg-slate-50 p-3 text-xs text-slate-500">
                  Anda adalah pelapor asli laporan ini.
                </p>
              ) : isSupporter ? (
                <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-xs font-medium text-emerald-700">
                  Anda terdaftar sebagai pendukung laporan ini.
                </p>
              ) : null}

              {canSupport && (
                <form
                  action={supportReportAction}
                  className="mt-4 space-y-3 border-t border-slate-100 pt-4"
                >
                  <input type="hidden" name="report_id" value={report.id} />
                  <div>
                    <label htmlFor="note" className="label">
                      Catatan (opsional)
                    </label>
                    <textarea
                      id="note"
                      name="note"
                      rows={2}
                      maxLength={500}
                      className="input"
                      placeholder="Catatan (opsional)"
                    />
                  </div>
                  <button type="submit" className="btn-primary w-full">
                    Saya juga mengalami ini
                  </button>
                </form>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="font-semibold text-slate-900">Feedback pelapor</h2>
            </div>
            <div className="card-body">
              {report.feedback ? (
                <>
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
                  <p className="mt-2 text-[11px] text-slate-400">
                    Dikirim {formatLongDateTime(report.feedback.created_at)}
                  </p>
                </>
              ) : canFeedback ? (
                <>
                  <p className="text-sm text-slate-600">
                    Perbaikan sudah selesai. Beri penilaian Anda agar kualitas layanan Sarpras
                    dapat diukur.
                  </p>
                  <form action={feedbackAction} className="mt-4 space-y-4">
                    <input type="hidden" name="report_id" value={report.id} />
                    <fieldset>
                      <legend className="label">
                        Rating <span className="text-rose-500">*</span>
                      </legend>
                      <div className="flex gap-2">
                        {[1, 2, 3, 4, 5].map((i) => (
                          <label key={i} className="cursor-pointer">
                            <input
                              type="radio"
                              name="rating"
                              value={i}
                              className="peer sr-only"
                              required
                            />
                            <span className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 text-slate-300 transition hover:bg-slate-50 peer-checked:border-amber-300 peer-checked:bg-amber-50 peer-checked:text-amber-500">
                              <Icon name="star" className="h-5 w-5" />
                            </span>
                            <span className="sr-only">{i} bintang</span>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                    <div>
                      <label htmlFor="review" className="label">
                        Ulasan (opsional)
                      </label>
                      <textarea
                        id="review"
                        name="review"
                        rows={3}
                        maxLength={2000}
                        className="input"
                        placeholder="Ulasan perbaikan (opsional)"
                      />
                    </div>
                    <button type="submit" className="btn-success w-full">
                      Kirim Feedback &amp; Tutup Laporan
                    </button>
                  </form>
                </>
              ) : report.status === 'selesai' ? (
                <p className="text-sm text-slate-500">
                  Feedback hanya dapat dikirim oleh pelapor asli laporan ini.
                </p>
              ) : (
                <p className="text-sm text-slate-500">
                  Formulir feedback tersedia setelah laporan berstatus <strong>Selesai</strong>.
                </p>
              )}
            </div>
          </div>

          {report.duplicateChecks.length > 0 && (
            <div className="card">
              <div className="card-header">
                <h2 className="font-semibold text-slate-900">Jejak pemeriksaan</h2>
              </div>
              <div className="card-body space-y-3">
                {report.duplicateChecks.map((check) => (
                  <div key={check.id} className="rounded-xl border border-slate-200 p-3">
                    <ResultBadge decision={check.decision} />
                    <p className="mt-2 text-xs text-slate-600">{check.reason}</p>
                    <p className="mt-1 text-[11px] text-slate-400">
                      Kemiripan {percent(check.confidence)} · {check.model || 'tanpa model'} ·{' '}
                      {formatLongDateTime(check.created_at)}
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
