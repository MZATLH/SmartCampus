import Link from 'next/link';
import { notFound } from 'next/navigation';
import Flash from '@/components/Flash';
import StatusBadge from '@/components/StatusBadge';
import { getCurrentUser } from '@/lib/auth';
import { getReportBundle, getReportByTicket } from '@/lib/data';
import { isSubscribed } from '@/lib/reports';
import { db } from '@/lib/supabase';
import { formatLongDate, formatDateTime } from '@/lib/format';
import { supportReportAction, subscribeReportAction } from '@/app/actions/reports';

export async function generateMetadata({ params }) {
  const { ticket } = await params;
  return { title: ticket };
}

export default async function PublicReportDetailPage({ params, searchParams }) {
  const { ticket } = await params;
  const query = (await searchParams) || {};

  const base = await getReportByTicket(decodeURIComponent(ticket));
  if (!base || base.status === 'digabung') notFound();

  const report = await getReportBundle(base);
  const user = await getCurrentUser();

  const isOwner = Boolean(user && report.reporter_id === user.id);
  let isSupporter = false;

  if (user && user.role_name === 'pelapor' && !isOwner) {
    const { data } = await db
      .from('report_supporters')
      .select('id')
      .eq('report_id', report.id)
      .eq('user_id', user.id)
      .maybeSingle();
    isSupporter = Boolean(data);
  }

  const subscribed =
    user && user.role_name === 'pelapor' && !isOwner && !isSupporter
      ? await isSubscribed(report.id, user.id)
      : false;

  const active = ['pending', 'diproses'].includes(report.status);
  const canSupport = Boolean(user && user.role_name === 'pelapor' && active && !isOwner && !isSupporter);
  const canViewPhotos = Boolean(
    user && (isOwner || isSupporter || ['sarpras', 'superadmin'].includes(user.role_name)),
  );

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <nav className="flex items-center gap-2 text-sm text-slate-500">
        <Link href="/laporan" className="font-semibold text-indigo-600 hover:underline">
          Laporan Publik
        </Link>
        <span>/</span>
        <span className="font-mono text-xs">{report.ticket_no}</span>
      </nav>

      <Flash success={query.success} error={query.error} />

      <div className="card overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-5 sm:px-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-bold text-indigo-600">
                  {report.ticket_no}
                </span>
                <StatusBadge status={report.status} />
              </div>
              <h1 className="mt-2 text-xl font-black text-slate-900">
                {report.facility?.name}
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                {report.facility?.location?.name}
                {report.facility?.location?.building ? ` · ${report.facility.location.building}` : ''}
                {report.facility?.category?.name ? ` · ${report.facility.category.name}` : ''}
              </p>
            </div>
            <div className="text-right text-xs text-slate-400">
              <p>{formatLongDate(report.created_at)}</p>
              <p className="mt-1">{report.supporters?.length || 0} pendukung</p>
            </div>
          </div>
        </div>

        <div className="card-body space-y-6">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Deskripsi
            </h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
              {report.description}
            </p>
          </div>

          <div>
            <h2 className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Detail lokasi
            </h2>
            <p className="mt-2 text-sm text-slate-700">{report.location_detail}</p>
          </div>

          {(report.completion_note || report.completion_photo_path) && (
            <div className="space-y-3 rounded-xl border border-emerald-200/70 bg-emerald-50/50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xs font-bold uppercase tracking-wide text-emerald-700">
                  Bukti penyelesaian &amp; catatan petugas
                </h2>
                {report.completed_at && (
                  <span className="text-xs text-slate-400">
                    {formatDateTime(report.completed_at)}
                  </span>
                )}
              </div>
              {report.completion_note && (
                <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
                  {report.completion_note}
                </p>
              )}
              {report.completion_photo_path &&
                (canViewPhotos ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={`/api/photo/${report.id}?type=completion`}
                    alt={`Foto bukti penyelesaian ${report.ticket_no}`}
                    className="max-h-[22rem] w-full rounded-xl border border-slate-200 object-cover"
                  />
                ) : (
                  <p className="text-xs text-slate-500">
                    Masuk sebagai pelapor atau petugas untuk melihat foto bukti penyelesaian.
                  </p>
                ))}
            </div>
          )}

          <div>
            <h2 className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Perkembangan
            </h2>
            <ol className="mt-3 space-y-3 border-l border-slate-200 pl-5">
              {(report.statusLogs || []).map((log) => (
                <li key={log.id} className="relative">
                  <span className="absolute -left-[1.6rem] top-1.5 h-2.5 w-2.5 rounded-full bg-indigo-500 ring-4 ring-indigo-50" />
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-800">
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
                      {formatDateTime(log.created_at)}
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-body flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-slate-800">
              Ingin melaporkan masalah yang sama?
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Masuk untuk membuat laporan atau memantau laporan ini.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!user ? (
              <Link href="/login" className="btn-primary btn-sm">
                Masuk
              </Link>
            ) : isOwner || isSupporter ? (
              <Link
                href={`/pelapor/reports/${report.id}`}
                className="btn-primary btn-sm"
              >
                Buka Laporan Saya
              </Link>
            ) : user.role_name === 'pelapor' && active ? (
              <>
                <form action={supportReportAction}>
                  <input type="hidden" name="report_id" value={report.id} />
                  <input
                    type="hidden"
                    name="return_to"
                    value={`/laporan/${report.ticket_no}`}
                  />
                  <button type="submit" className="btn-secondary btn-sm">
                    Saya Juga Mengalami
                  </button>
                </form>

                {subscribed ? (
                  <span className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
                    Notifikasi selesai aktif
                  </span>
                ) : (
                  <form action={subscribeReportAction}>
                    <input type="hidden" name="report_id" value={report.id} />
                    <input
                      type="hidden"
                      name="return_to"
                      value={`/laporan/${report.ticket_no}`}
                    />
                    <button type="submit" className="btn-secondary btn-sm">
                      Beri Tahu Saat Selesai
                    </button>
                  </form>
                )}
              </>
            ) : user.role_name === 'sarpras' ? (
              <Link
                href={`/sarpras/reports/${report.id}`}
                className="btn-primary btn-sm"
              >
                Buka di Sarpras
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
