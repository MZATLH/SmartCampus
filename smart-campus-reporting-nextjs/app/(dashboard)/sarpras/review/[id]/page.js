import Link from 'next/link';
import { notFound } from 'next/navigation';
import PageShell from '@/components/PageShell';
import Icon from '@/components/Icon';
import StatusBadge from '@/components/StatusBadge';
import ResultBadge from '@/components/ResultBadge';
import ReviewDecisionForm from '@/components/ReviewDecisionForm';
import { requireUser } from '@/lib/auth';
import { getReportBundle, getReportById } from '@/lib/data';
import { formatDateTime, percent } from '@/lib/format';

export const metadata = { title: 'Keputusan Duplikat' };

export default async function ReviewShowPage({ params, searchParams }) {
  await requireUser('sarpras');
  const { id } = await params;
  const query = (await searchParams) || {};

  const base = await getReportById(id);
  if (!base) notFound();

  const report = await getReportBundle(base);

  let parent = null;
  if (report.suspected_parent_id) {
    const parentBase = await getReportById(report.suspected_parent_id);
    if (parentBase) parent = await getReportBundle(parentBase);
  }

  return (
    <PageShell
      title="Keputusan Duplikat"
      subtitle={`${report.ticket_no} vs ${parent?.ticket_no || 'laporan induk tidak ditemukan'}`}
      success={query.success}
      error={query.error}
      actions={
        <Link href="/sarpras/review" className="btn-secondary btn-sm">
          <Icon name="arrow-left" className="h-4 w-4" /> Antrean
        </Link>
      }
    >
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="card ring-2 ring-amber-300">
            <div className="card-header bg-amber-50/70">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wide text-amber-700">
                  Laporan baru — perlu tinjauan
                </p>
                <p className="mt-1 font-mono text-sm font-bold text-slate-900">
                  {report.ticket_no}
                </p>
              </div>
              <StatusBadge status={report.status} />
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/api/photo/${report.id}`}
              alt="Foto laporan baru"
              className="h-52 w-full object-cover"
            />
            <div className="card-body space-y-3">
              <p className="text-sm leading-relaxed text-slate-700">{report.description}</p>
              <dl className="space-y-1.5 text-xs text-slate-500">
                <div>
                  <span className="font-semibold text-slate-600">Fasilitas:</span>{' '}
                  {report.facility?.name} — {report.facility?.location?.name}
                </div>
                <div>
                  <span className="font-semibold text-slate-600">Detail lokasi:</span>{' '}
                  {report.location_detail}
                </div>
                <div>
                  <span className="font-semibold text-slate-600">Pelapor:</span>{' '}
                  {report.reporter?.name}
                </div>
                <div>
                  <span className="font-semibold text-slate-600">Dibuat:</span>{' '}
                  {formatDateTime(report.created_at)}
                </div>
              </dl>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
                  Laporan induk yang diduga
                </p>
                <p className="mt-1 font-mono text-sm font-bold text-slate-900">
                  {parent?.ticket_no || 'Tidak tersedia'}
                </p>
              </div>
              {parent && <StatusBadge status={parent.status} />}
            </div>

            {parent ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/photo/${parent.id}`}
                  alt="Foto laporan induk"
                  className="h-52 w-full object-cover"
                />
                <div className="card-body space-y-3">
                  <p className="text-sm leading-relaxed text-slate-700">{parent.description}</p>
                  <dl className="space-y-1.5 text-xs text-slate-500">
                    <div>
                      <span className="font-semibold text-slate-600">Fasilitas:</span>{' '}
                      {parent.facility?.name} — {parent.facility?.location?.name}
                    </div>
                    <div>
                      <span className="font-semibold text-slate-600">Detail lokasi:</span>{' '}
                      {parent.location_detail}
                    </div>
                    <div>
                      <span className="font-semibold text-slate-600">Pelapor:</span>{' '}
                      {parent.reporter?.name}
                    </div>
                    <div>
                      <span className="font-semibold text-slate-600">Dibuat:</span>{' '}
                      {formatDateTime(parent.created_at)}
                    </div>
                    <div>
                      <span className="font-semibold text-slate-600">Pendukung:</span>{' '}
                      {parent.supporters.length} orang
                    </div>
                  </dl>
                  <Link href={`/sarpras/reports/${parent.id}`} className="btn-ghost btn-sm">
                    Buka detail laporan induk
                  </Link>
                </div>
              </>
            ) : (
              <div className="card-body">
                <p className="text-sm text-rose-600">
                  Laporan induk sudah tidak tersedia. Opsi gabungkan dinonaktifkan; nyatakan laporan
                  baru ini bukan duplikat.
                </p>
              </div>
            )}
          </div>
        </div>

        {report.duplicateChecks.length > 0 && (
          <div className="card">
            <div className="card-header">
              <h2 className="font-semibold text-slate-900">Hasil pemeriksaan AI</h2>
            </div>
            <div className="card-body space-y-3">
              {report.duplicateChecks.map((check) => (
                <div key={check.id} className="rounded-xl border border-slate-200 p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <ResultBadge decision={check.decision} />
                    <span className="text-xs font-semibold text-slate-600">
                      {percent(check.confidence)} kemiripan
                    </span>
                    <span className="text-xs text-slate-400">
                      {check.model || 'tanpa model'} · {check.latency_ms} ms
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-slate-600">{check.reason}</p>
                  {check.ai_error && (
                    <p className="mt-1 rounded-lg bg-slate-50 p-2 text-[11px] text-slate-500">
                      Error: {check.ai_error}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="card">
          <div className="card-header">
            <h2 className="font-semibold text-slate-900">Keputusan Petugas Sarpras</h2>
          </div>
          <div className="card-body">
            <ReviewDecisionForm
              reportId={report.id}
              parentTicket={parent?.ticket_no}
              canMerge={Boolean(parent && ['pending', 'diproses'].includes(parent.status))}
            />
          </div>
        </div>
      </div>
    </PageShell>
  );
}
