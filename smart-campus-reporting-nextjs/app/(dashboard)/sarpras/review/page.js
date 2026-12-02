import Link from 'next/link';
import PageShell from '@/components/PageShell';
import Icon from '@/components/Icon';
import Pagination from '@/components/Pagination';
import { requireUser } from '@/lib/auth';
import { getReportsPage } from '@/lib/data';
import { formatDateTime } from '@/lib/format';

export const metadata = { title: 'Tinjauan Duplikat' };

export default async function ReviewIndexPage({ searchParams }) {
  await requireUser('sarpras');
  const params = (await searchParams) || {};
  const page = Math.max(1, Number(params.page || 1));

  const result = await getReportsPage(
    { needs_review: true, status: 'pending' },
    { page, perPage: 12 },
  );

  return (
    <PageShell
      title="Tinjauan Duplikat"
      subtitle="Laporan yang menunggu keputusan gabung atau proses terpisah"
      success={params.success}
      error={params.error}
      actions={
        <Link href="/sarpras/reports?review=1" className="btn-secondary btn-sm">
          <Icon name="filter" className="h-4 w-4" /> Filter di Semua Laporan
        </Link>
      }
    >
      <div className="card">
        <div className="card-header bg-amber-50/60">
          <div className="flex items-center gap-2">
            <Icon name="shield" className="h-5 w-5 text-amber-600" />
            <div>
              <h2 className="font-semibold text-slate-900">Antrean tinjauan</h2>
              <p className="text-xs text-slate-500">
                {result.total} laporan pending bertanda perlu tinjauan duplikat.
              </p>
            </div>
          </div>
        </div>

        {result.items.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-emerald-100 text-emerald-600">
              <Icon name="check" className="h-6 w-6" />
            </span>
            <p className="mt-4 font-semibold text-slate-700">Antrean bersih</p>
            <p className="mt-1 text-sm text-slate-500">
              Tidak ada dugaan duplikat yang menunggu keputusan.
            </p>
          </div>
        ) : (
          <>
            <ul className="divide-y divide-slate-100">
              {result.items.map((report) => (
                <li key={report.id} className="p-5">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`/api/photo/${report.id}`}
                      alt={`Foto ${report.ticket_no}`}
                      className="h-28 w-full rounded-xl object-cover lg:w-40"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-indigo-600">
                          {report.ticket_no}
                        </span>
                        <span className="badge bg-amber-100 text-amber-800 ring-amber-200">
                          Perlu tinjauan
                        </span>
                        {report.suspected_parent && (
                          <span className="text-xs text-slate-400">
                            diduga duplikat dari{' '}
                            <strong className="font-mono">{report.suspected_parent.ticket_no}</strong>
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 line-clamp-2 text-sm text-slate-700">
                        {report.description}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {report.facility?.name} · {report.facility?.location?.name} · pelapor{' '}
                        {report.reporter?.name} · {formatDateTime(report.created_at)}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {report.supporters_count || 0} pendukung
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <Link href={`/sarpras/reports/${report.id}`} className="btn-ghost btn-sm">
                        Detail
                      </Link>
                      <Link href={`/sarpras/review/${report.id}`} className="btn-primary btn-sm">
                        <Icon name="shield" className="h-4 w-4" /> Tinjau
                      </Link>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <div className="border-t border-slate-100 px-5 py-4">
              <Pagination
                page={result.page}
                total={result.total}
                perPage={result.perPage}
                basePath="/sarpras/review"
              />
            </div>
          </>
        )}
      </div>
    </PageShell>
  );
}
