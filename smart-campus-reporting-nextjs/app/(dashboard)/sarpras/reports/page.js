import Link from 'next/link';
import PageShell from '@/components/PageShell';
import Icon from '@/components/Icon';
import Pagination from '@/components/Pagination';
import StatusBadge from '@/components/StatusBadge';
import { requireUser } from '@/lib/auth';
import { getFacilities, getPriorities, getReportsPage } from '@/lib/data';
import { STATUS_ORDER, STATUSES } from '@/lib/constants';
import { formatDate } from '@/lib/format';

export const metadata = { title: 'Semua Laporan' };

export default async function SarprasReportsPage({ searchParams }) {
  await requireUser('sarpras');
  const params = (await searchParams) || {};
  const page = Math.max(1, Number(params.page || 1));

  const [result, priorities, facilities] = await Promise.all([
    getReportsPage(
      {
        q: params.q || '',
        status: params.status || '',
        priority_id: params.priority_id || '',
        facility_id: params.facility_id || '',
        from: params.from || '',
        to: params.to || '',
        needs_review: params.review === '1',
      },
      { page, perPage: 12 },
    ),
    getPriorities(),
    getFacilities(),
  ]);

  const hasFilters = ['q', 'status', 'priority_id', 'facility_id', 'from', 'to', 'review'].some(
    (key) => params[key],
  );

  return (
    <PageShell
      title="Semua Laporan"
      subtitle="Kelola antrean perbaikan fasilitas kampus"
      success={params.success}
      error={params.error}
      actions={
        <Link href="/sarpras/review" className="btn-secondary btn-sm">
          <Icon name="shield" className="h-4 w-4" /> Tinjauan Duplikat
        </Link>
      }
    >
      <div className="space-y-5">
        <form method="GET" action="/sarpras/reports" className="card">
          <div className="card-body grid gap-3 md:grid-cols-2 xl:grid-cols-7">
            <div className="xl:col-span-2">
              <label className="label" htmlFor="q">
                Cari
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400">
                  <Icon name="search" className="h-4 w-4" />
                </span>
                <input
                  id="q"
                  name="q"
                  type="search"
                  defaultValue={params.q || ''}
                  className="input !pl-9"
                  placeholder="Tiket, deskripsi, lokasi"
                />
              </div>
            </div>

            <div>
              <label className="label" htmlFor="status">
                Status
              </label>
              <select id="status" name="status" className="input" defaultValue={params.status || ''}>
                <option value="">Semua</option>
                {STATUS_ORDER.map((status) => (
                  <option key={status} value={status}>
                    {STATUSES[status].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label" htmlFor="priority_id">
                Prioritas
              </label>
              <select
                id="priority_id"
                name="priority_id"
                className="input"
                defaultValue={params.priority_id || ''}
              >
                <option value="">Semua</option>
                {priorities.map((priority) => (
                  <option key={priority.id} value={priority.id}>
                    {priority.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label" htmlFor="facility_id">
                Fasilitas
              </label>
              <select
                id="facility_id"
                name="facility_id"
                className="input"
                defaultValue={params.facility_id || ''}
              >
                <option value="">Semua</option>
                {facilities.map((facility) => (
                  <option key={facility.id} value={facility.id}>
                    {facility.name} — {facility.location?.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label" htmlFor="from">
                Dari
              </label>
              <input
                id="from"
                name="from"
                type="date"
                defaultValue={params.from || ''}
                className="input"
              />
            </div>

            <div>
              <label className="label" htmlFor="to">
                Sampai
              </label>
              <input
                id="to"
                name="to"
                type="date"
                defaultValue={params.to || ''}
                className="input"
              />
            </div>

            <div className="flex items-end gap-2 md:col-span-2 xl:col-span-7">
              <label className="flex items-center gap-2 text-sm text-slate-600">
                <input
                  type="checkbox"
                  name="review"
                  value="1"
                  defaultChecked={params.review === '1'}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                Hanya yang perlu tinjauan
              </label>
              <button type="submit" className="btn-primary btn-sm ml-auto">
                <Icon name="filter" className="h-4 w-4" /> Terapkan
              </button>
              {hasFilters && (
                <Link href="/sarpras/reports" className="btn-ghost btn-sm">
                  Reset
                </Link>
              )}
            </div>
          </div>
        </form>

        <div className="card">
          <div className="card-header">
            <h2 className="font-semibold text-slate-900">Antrean laporan</h2>
            <span className="badge bg-slate-100 text-slate-700 ring-slate-200">
              {result.total} hasil
            </span>
          </div>

          {result.items.length === 0 ? (
            <div className="px-6 py-16 text-center text-sm text-slate-500">
              Tidak ada laporan yang cocok dengan filter.
            </div>
          ) : (
            <>
              <div className="table-wrap">
                <table className="table-base">
                  <thead>
                    <tr>
                      <th>Laporan</th>
                      <th>Fasilitas</th>
                      <th>Pelapor</th>
                      <th>Status</th>
                      <th>Prioritas</th>
                      <th>Pendukung</th>
                      <th>Tanggal</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {result.items.map((report) => {
                      const review = report.needs_review && report.status === 'pending';
                      return (
                        <tr key={report.id} className="hover:bg-slate-50">
                          <td>
                            <p className="font-mono text-xs font-semibold text-indigo-600">
                              {report.ticket_no}
                            </p>
                            <p className="mt-0.5 line-clamp-1 max-w-xs text-sm text-slate-600">
                              {report.description}
                            </p>
                          </td>
                          <td className="text-sm text-slate-600">
                            {report.facility?.name}
                            <span className="block text-xs text-slate-400">
                              {report.facility?.location?.name}
                            </span>
                          </td>
                          <td className="text-sm text-slate-600">{report.reporter?.name}</td>
                          <td>
                            <StatusBadge status={report.status} />
                            {report.needs_review && (
                              <span className="mt-1 block text-[11px] font-semibold text-rose-600">
                                Perlu tinjauan
                              </span>
                            )}
                          </td>
                          <td className="text-sm text-slate-600">{report.priority?.name || '—'}</td>
                          <td className="text-sm text-slate-600">{report.supporters_count || 0}</td>
                          <td className="whitespace-nowrap text-xs text-slate-500">
                            {formatDate(report.created_at)}
                          </td>
                          <td className="text-right">
                            <Link
                              href={review ? `/sarpras/review/${report.id}` : `/sarpras/reports/${report.id}`}
                              className="btn-ghost btn-sm"
                            >
                              {review ? 'Tinjau' : 'Kelola'}
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="border-t border-slate-100 px-5 py-4">
                <Pagination
                  page={result.page}
                  total={result.total}
                  perPage={result.perPage}
                  basePath="/sarpras/reports"
                  params={{
                    q: params.q || '',
                    status: params.status || '',
                    priority_id: params.priority_id || '',
                    facility_id: params.facility_id || '',
                    from: params.from || '',
                    to: params.to || '',
                    review: params.review === '1' ? '1' : '',
                  }}
                />
              </div>
            </>
          )}
        </div>
      </div>
    </PageShell>
  );
}
