import Link from 'next/link';
import PageShell from '@/components/PageShell';
import Icon from '@/components/Icon';
import Pagination from '@/components/Pagination';
import StatusBadge from '@/components/StatusBadge';
import { requireUser } from '@/lib/auth';
import { getFacilities, getReportsPage } from '@/lib/data';
import { STATUS_ORDER, STATUSES } from '@/lib/constants';
import { formatDate } from '@/lib/format';

export const metadata = { title: 'Laporan Saya' };

export default async function MyReportsPage({ searchParams }) {
  const user = await requireUser('pelapor');
  const params = (await searchParams) || {};
  const page = Math.max(1, Number(params.page || 1));

  const [result, facilities] = await Promise.all([
    getReportsPage(
      {
        reporterOrSupported: user.id,
        q: params.q || '',
        status: params.status || '',
        facility_id: params.facility_id || '',
        from: params.from || '',
        to: params.to || '',
      },
      { page, perPage: 10 },
    ),
    getFacilities(),
  ]);

  const hasFilters = ['q', 'status', 'facility_id', 'from', 'to'].some((key) => params[key]);

  return (
    <PageShell
      title="Laporan Saya"
      subtitle="Laporan yang Anda buat dan dukung"
      success={params.success}
      error={params.error}
      actions={
        <Link href="/pelapor/reports/create" className="btn-primary btn-sm">
          <Icon name="plus" className="h-4 w-4" /> Buat Laporan
        </Link>
      }
    >
      <div className="space-y-5">
        <form method="GET" action="/pelapor/reports" className="card">
          <div className="card-body grid gap-3 md:grid-cols-2 xl:grid-cols-6">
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
                  placeholder="Nomor tiket atau deskripsi"
                />
              </div>
            </div>

            <div>
              <label className="label" htmlFor="status">
                Status
              </label>
              <select id="status" name="status" className="input" defaultValue={params.status || ''}>
                <option value="">Semua status</option>
                {STATUS_ORDER.map((status) => (
                  <option key={status} value={status}>
                    {STATUSES[status].label}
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
                <option value="">Semua fasilitas</option>
                {facilities.map((facility) => (
                  <option key={facility.id} value={facility.id}>
                    {facility.name} — {facility.location?.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label" htmlFor="from">
                Dari tanggal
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
                Sampai tanggal
              </label>
              <input
                id="to"
                name="to"
                type="date"
                defaultValue={params.to || ''}
                className="input"
              />
            </div>

            <div className="flex items-end gap-2 md:col-span-2 xl:col-span-6">
              <button type="submit" className="btn-primary btn-sm">
                <Icon name="filter" className="h-4 w-4" /> Terapkan Filter
              </button>
              {hasFilters && (
                <Link href="/pelapor/reports" className="btn-ghost btn-sm">
                  Reset
                </Link>
              )}
            </div>
          </div>
        </form>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="font-semibold text-slate-900">Daftar laporan</h2>
              <p className="text-xs text-slate-500">{result.total} laporan ditemukan.</p>
            </div>
          </div>

          {result.items.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400">
                <Icon name="list" className="h-6 w-6" />
              </span>
              <p className="mt-4 font-semibold text-slate-700">Tidak ada laporan yang cocok</p>
              <p className="mt-1 text-sm text-slate-500">
                Coba ubah filter atau buat laporan baru.
              </p>
              <Link href="/pelapor/reports/create" className="btn-primary btn-sm mt-5">
                Buat Laporan
              </Link>
            </div>
          ) : (
            <>
              <div className="table-wrap">
                <table className="table-base">
                  <thead>
                    <tr>
                      <th>Laporan</th>
                      <th>Fasilitas</th>
                      <th>Status</th>
                      <th>Prioritas</th>
                      <th>Pendukung</th>
                      <th>Tanggal</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {result.items.map((report) => (
                      <tr key={report.id} className="hover:bg-slate-50">
                        <td>
                          <p className="font-mono text-xs font-semibold text-indigo-600">
                            {report.ticket_no}
                          </p>
                          <p className="mt-0.5 line-clamp-1 max-w-xs text-sm text-slate-600">
                            {report.description}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-400">
                            {report.location_detail}
                          </p>
                        </td>
                        <td className="text-sm text-slate-600">
                          {report.facility?.name}
                          <span className="block text-xs text-slate-400">
                            {report.facility?.location?.name}
                          </span>
                        </td>
                        <td>
                          <StatusBadge status={report.status} />
                          {report.needs_review && (
                            <span className="mt-1 block text-[11px] font-medium text-amber-600">
                              Perlu tinjauan
                            </span>
                          )}
                        </td>
                        <td className="text-sm text-slate-600">
                          {report.priority?.name || '—'}
                        </td>
                        <td className="text-sm text-slate-600">{report.supporters_count || 0}</td>
                        <td className="whitespace-nowrap text-xs text-slate-500">
                          {formatDate(report.created_at)}
                        </td>
                        <td className="text-right">
                          <Link
                            href={`/pelapor/reports/${report.id}`}
                            className="btn-ghost btn-sm"
                          >
                            Detail <Icon name="arrow-right" className="h-3.5 w-3.5" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="border-t border-slate-100 px-5 py-4">
                <Pagination
                  page={result.page}
                  total={result.total}
                  perPage={result.perPage}
                  basePath="/pelapor/reports"
                  params={{
                    q: params.q || '',
                    status: params.status || '',
                    facility_id: params.facility_id || '',
                    from: params.from || '',
                    to: params.to || '',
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
