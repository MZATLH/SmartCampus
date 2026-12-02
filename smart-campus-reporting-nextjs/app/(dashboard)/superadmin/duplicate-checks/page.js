import Link from 'next/link';
import PageShell from '@/components/PageShell';
import Icon from '@/components/Icon';
import Pagination from '@/components/Pagination';
import ResultBadge from '@/components/ResultBadge';
import { requireUser } from '@/lib/auth';
import {
  getDuplicateChecksPage,
  getDuplicateSummary,
  getFacilities,
} from '@/lib/data';
import { DECISIONS } from '@/lib/constants';
import { formatDateTime, percent } from '@/lib/format';

export const metadata = { title: 'Audit Cek AI' };

export default async function DuplicateChecksPage({ searchParams }) {
  await requireUser('superadmin');
  const params = (await searchParams) || {};
  const page = Math.max(1, Number(params.page || 1));

  const [summary, facilities, result] = await Promise.all([
    getDuplicateSummary(),
    getFacilities(),
    getDuplicateChecksPage(
      {
        decision: params.decision || '',
        ai_status: params.ai_status || '',
        facility_id: params.facility_id || '',
        from: params.from || '',
        to: params.to || '',
      },
      { page, perPage: 15 },
    ),
  ]);

  const hasFilters = ['decision', 'ai_status', 'facility_id', 'from', 'to'].some(
    (key) => params[key],
  );

  return (
    <PageShell
      title="Audit Cek AI"
      subtitle="Jejak setiap pemeriksaan duplikat untuk transparansi"
      success={params.success}
      error={params.error}
      actions={
        <Link href="/superadmin" className="btn-secondary btn-sm">
          <Icon name="chart" className="h-4 w-4" /> Statistik
        </Link>
      }
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ['Total Pemeriksaan', summary.total, 'bg-slate-100 text-slate-700'],
            ['Terkonfirmasi', summary.confirmed, 'bg-rose-100 text-rose-700'],
            ['Dugaan', summary.suspected, 'bg-amber-100 text-amber-700'],
            ['AI Gagal', summary.failed, 'bg-indigo-100 text-indigo-700'],
          ].map(([label, value, color]) => (
            <div key={label} className="card">
              <div className="card-body flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {label}
                  </p>
                  <p className="mt-1 text-2xl font-black text-slate-900">{value}</p>
                </div>
                <span className={`grid h-10 w-10 place-items-center rounded-xl ${color}`}>
                  <Icon name="sparkles" className="h-5 w-5" />
                </span>
              </div>
            </div>
          ))}
        </div>

        <form method="GET" action="/superadmin/duplicate-checks" className="card">
          <div className="card-body grid gap-3 md:grid-cols-2 xl:grid-cols-6">
            <div>
              <label className="label" htmlFor="decision">
                Keputusan
              </label>
              <select
                id="decision"
                name="decision"
                className="input"
                defaultValue={params.decision || ''}
              >
                <option value="">Semua</option>
                {Object.entries(DECISIONS).map(([value, config]) => (
                  <option key={value} value={value}>
                    {config.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="ai_status">
                Status AI
              </label>
              <select
                id="ai_status"
                name="ai_status"
                className="input"
                defaultValue={params.ai_status || ''}
              >
                <option value="">Semua</option>
                <option value="sukses">Tanpa error</option>
                <option value="gagal">Ada error</option>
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
            <div className="flex items-end gap-2">
              <button type="submit" className="btn-primary btn-sm">
                Terapkan
              </button>
              {hasFilters && (
                <Link href="/superadmin/duplicate-checks" className="btn-ghost btn-sm">
                  Reset
                </Link>
              )}
            </div>
          </div>
        </form>

        <div className="card">
          <div className="card-header">
            <h2 className="font-semibold text-slate-900">Log pemeriksaan</h2>
            <span className="badge bg-slate-100 text-slate-700 ring-slate-200">
              {result.total} baris
            </span>
          </div>

          {result.items.length === 0 ? (
            <div className="px-6 py-16 text-center text-sm text-slate-500">
              Belum ada pemeriksaan yang cocok dengan filter.
            </div>
          ) : (
            <>
              <div className="table-wrap">
                <table className="table-base">
                  <thead>
                    <tr>
                      <th>Waktu</th>
                      <th>Pelapor</th>
                      <th>Fasilitas</th>
                      <th>Keputusan</th>
                      <th>Kemiripan</th>
                      <th>Model / Latensi</th>
                      <th>Laporan</th>
                      <th>Catatan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.items.map((check) => (
                      <tr key={check.id} className="hover:bg-slate-50">
                        <td className="whitespace-nowrap text-xs text-slate-500">
                          {formatDateTime(check.created_at)}
                        </td>
                        <td className="text-sm text-slate-600">{check.user?.name}</td>
                        <td className="text-sm text-slate-600">
                          {check.facility?.name}
                          <span className="block text-xs text-slate-400">
                            {check.facility?.location?.name}
                          </span>
                        </td>
                        <td>
                          <ResultBadge decision={check.decision} />
                        </td>
                        <td className="whitespace-nowrap text-sm font-semibold text-slate-700">
                          {percent(check.confidence)}
                        </td>
                        <td className="text-xs text-slate-500">
                          {check.model || '—'}
                          <span className="block text-slate-400">{check.latency_ms} ms</span>
                        </td>
                        <td className="text-xs">
                          {check.report ? (
                            <Link
                              href={`/sarpras/reports/${check.report.id}`}
                              className="font-mono font-semibold text-indigo-600 hover:underline"
                            >
                              {check.report.ticket_no}
                            </Link>
                          ) : (
                            <span className="text-slate-400">Tidak tersimpan</span>
                          )}
                          {check.matchedReport && (
                            <span className="block text-slate-400">
                              mirip {check.matchedReport.ticket_no}
                            </span>
                          )}
                        </td>
                        <td className="max-w-xs">
                          <p className="line-clamp-2 text-xs text-slate-600">{check.reason}</p>
                          {check.ai_error && (
                            <p className="mt-1 line-clamp-2 rounded bg-rose-50 p-1.5 text-[11px] text-rose-600">
                              {check.ai_error}
                            </p>
                          )}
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
                  basePath="/superadmin/duplicate-checks"
                  params={{
                    decision: params.decision || '',
                    ai_status: params.ai_status || '',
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
