import Link from 'next/link';
import PageShell from '@/components/PageShell';
import StatusBadge from '@/components/StatusBadge';
import Icon from '@/components/Icon';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/supabase';
import { attachSupporterCounts, hydrateReports } from '@/lib/data';
import { STATUSES, STATUS_ORDER } from '@/lib/constants';
import { formatDate, shortLabel } from '@/lib/format';

export const metadata = { title: 'Dashboard Pelapor' };

export default async function PelaporDashboard({ searchParams }) {
  const user = await requireUser('pelapor');
  const query = (await searchParams) || {};

  const [{ data: mine }, { data: supportRows }] = await Promise.all([
    db
      .from('reports')
      .select('*')
      .eq('reporter_id', user.id)
      .order('created_at', { ascending: false }),
    db.from('report_supporters').select('report_id').eq('user_id', user.id),
  ]);

  const reports = mine || [];
  const total = reports.length;
  const active = reports.filter((row) => ['pending', 'diproses'].includes(row.status)).length;
  const resolved = reports.filter((row) => ['selesai', 'closed'].includes(row.status)).length;
  const merged = reports.filter((row) => row.status === 'digabung').length;

  const supportedIds = [...new Set((supportRows || []).map((row) => row.report_id))];
  const supported = supportedIds.length;

  const latestSlice = reports.slice(0, 5);
  const [{ data: supportedRows }, hydratedLatest, countedLatest] = await Promise.all([
    supportedIds.length
      ? db
          .from('reports')
          .select('*')
          .filter('id', 'in', '(' + supportedIds.join(',') + ')')
          .order('created_at', { ascending: false })
          .limit(4)
      : Promise.resolve({ data: [] }),
    hydrateReports(latestSlice),
    attachSupporterCounts(latestSlice),
  ]);

  const countMap = new Map(countedLatest.map((row) => [row.id, row.supporters_count || 0]));
  const latest = hydratedLatest.map((row) => ({
    ...row,
    supporters_count: countMap.get(row.id) || 0,
  }));
  const supportedReports = await hydrateReports(supportedRows || []);

  const statusCounts = Object.fromEntries(
    STATUS_ORDER.map((status) => [status, reports.filter((row) => row.status === status).length]),
  );

  const stats = [
    ['Laporan Aktif', active, 'Sedang pending atau diproses', 'clock', 'bg-amber-100 text-amber-700'],
    ['Selesai / Closed', resolved, 'Sudah ditangani Sarpras', 'check', 'bg-emerald-100 text-emerald-700'],
    ['Digabung', merged, 'Menjadi pendukung laporan induk', 'merge', 'bg-purple-100 text-purple-700'],
    ['Dukungan', supported, 'Laporan lain yang Anda dukung', 'users', 'bg-sky-100 text-sky-700'],
  ];

  return (
    <PageShell
      title="Dashboard Pelapor"
      subtitle={`Ringkasan laporan dan dukungan Anda di Smart Campus Reporting`}
      success={query.success}
      error={query.error}
      actions={
        <Link href="/pelapor/reports/create" className="btn-primary btn-sm">
          <Icon name="plus" className="h-4 w-4" /> Buat Laporan
        </Link>
      }
    >
      <div className="space-y-6">
        <div className="rounded-3xl bg-gradient-to-r from-indigo-600 via-indigo-600 to-sky-500 px-6 py-7 text-white shadow-lg shadow-indigo-200">
          <div className="flex flex-wrap items-center justify-between gap-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-100">
                Selamat datang kembali
              </p>
              <h2 className="mt-1 text-2xl font-black">{user.name}</h2>
              <p className="mt-1 text-sm text-indigo-100">
                {active > 0
                  ? `Anda memiliki ${active} laporan aktif yang sedang ditangani.`
                  : 'Tidak ada laporan aktif. Laporkan kerusakan agar segera ditangani.'}
              </p>
            </div>
            <div className="flex gap-3">
              <div className="rounded-2xl bg-white/10 px-5 py-3 text-center backdrop-blur">
                <p className="text-2xl font-black">{total}</p>
                <p className="text-[11px] uppercase tracking-wide text-indigo-100">Laporan</p>
              </div>
              <div className="rounded-2xl bg-white/10 px-5 py-3 text-center backdrop-blur">
                <p className="text-2xl font-black">{supported}</p>
                <p className="text-[11px] uppercase tracking-wide text-indigo-100">Dukungan</p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map(([label, value, hint, icon, color]) => (
            <div key={label} className="card">
              <div className="card-body flex items-start gap-4">
                <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${color}`}>
                  <Icon name={icon} className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {label}
                  </p>
                  <p className="mt-0.5 text-2xl font-black text-slate-900">{value}</p>
                  <p className="mt-0.5 text-xs text-slate-400">{hint}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
          <div className="card">
            <div className="card-header">
              <div>
                <h2 className="font-semibold text-slate-900">Laporan terbaru</h2>
                <p className="text-xs text-slate-500">Lima laporan terakhir yang Anda buat.</p>
              </div>
              <Link href="/pelapor/reports" className="btn-ghost btn-sm">
                Lihat semua
              </Link>
            </div>

            {latest.length === 0 ? (
              <div className="px-6 py-14 text-center">
                <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400">
                  <Icon name="photo" className="h-6 w-6" />
                </span>
                <p className="mt-4 font-semibold text-slate-700">Belum ada laporan</p>
                <p className="mt-1 text-sm text-slate-500">
                  Mulai dengan membuat laporan kerusakan pertama Anda.
                </p>
                <Link href="/pelapor/reports/create" className="btn-primary btn-sm mt-5">
                  Buat Laporan
                </Link>
              </div>
            ) : (
              <div className="table-wrap">
                <table className="table-base">
                  <thead>
                    <tr>
                      <th>Laporan</th>
                      <th>Fasilitas</th>
                      <th>Status</th>
                      <th>Tanggal</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {latest.map((report) => (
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
                        <td>
                          <StatusBadge status={report.status} />
                        </td>
                        <td className="whitespace-nowrap text-xs text-slate-500">
                          {formatDate(report.created_at)}
                        </td>
                        <td className="text-right">
                          <Link href={`/pelapor/reports/${report.id}`} className="btn-ghost btn-sm">
                            Detail
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="space-y-6">
            <div className="card">
              <div className="card-header">
                <h2 className="font-semibold text-slate-900">Distribusi status</h2>
              </div>
              <div className="card-body space-y-4">
                {STATUS_ORDER.map((status) => {
                  const count = statusCounts[status] || 0;
                  const percentage = total > 0 ? Math.round((count / total) * 100) : 0;
                  return (
                    <div key={status}>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-slate-600">{STATUSES[status].label}</span>
                        <span className="font-semibold text-slate-900">{count}</span>
                      </div>
                      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-indigo-500"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h2 className="font-semibold text-slate-900">Laporan yang Anda dukung</h2>
              </div>
              <div className="card-body">
                {supportedReports.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    Belum ada. Saat mengirim laporan yang mirip, Anda bisa memilih untuk menjadi
                    pendukung laporan yang sudah ada.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {supportedReports.map((report) => (
                      <li key={report.id}>
                        <Link
                          href={`/pelapor/reports/${report.id}`}
                          className="block rounded-xl border border-slate-200 p-3 transition hover:border-indigo-300 hover:bg-indigo-50/40"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[11px] font-semibold text-indigo-600">
                              {report.ticket_no}
                            </span>
                            <StatusBadge status={report.status} />
                          </div>
                          <p className="mt-1 line-clamp-2 text-sm text-slate-600">
                            {report.description}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">{shortLabel(report.facility)}</p>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
