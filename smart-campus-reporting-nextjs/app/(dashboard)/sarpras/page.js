import Link from 'next/link';
import PageShell from '@/components/PageShell';
import Icon from '@/components/Icon';
import StatusBadge from '@/components/StatusBadge';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/supabase';
import { attachSupporterCounts, getPriorities, hydrateReports } from '@/lib/data';

export const metadata = { title: 'Dashboard Sarpras' };

function startOfMonth() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
}

export default async function SarprasDashboard({ searchParams }) {
  await requireUser('sarpras');
  const params = (await searchParams) || {};

  const [{ data: rows }, priorityRows] = await Promise.all([
    db.from('reports').select('*').order('created_at', { ascending: false }),
    getPriorities(),
  ]);

  const allReports = rows || [];
  const pending = allReports.filter((row) => row.status === 'pending').length;
  const processing = allReports.filter((row) => row.status === 'diproses').length;
  const needsReview = allReports.filter((row) => row.needs_review && row.status === 'pending').length;
  const unassigned = allReports.filter((row) => row.status === 'pending' && !row.priority_id).length;
  const monthStart = startOfMonth();
  const completedThisMonth = allReports.filter(
    (row) => row.completed_at && row.completed_at >= monthStart,
  ).length;

  const reviewRaw = allReports.filter((row) => row.needs_review && row.status === 'pending').slice(0, 5);
  const latestRaw = allReports.slice(0, 6);

  const [reviewPreview, hydratedLatest, countedLatest] = await Promise.all([
    hydrateReports(reviewRaw),
    hydrateReports(latestRaw),
    attachSupporterCounts(latestRaw),
  ]);

  const countMap = new Map(countedLatest.map((row) => [row.id, row.supporters_count || 0]));
  const latest = hydratedLatest.map((row) => ({
    ...row,
    supporters_count: countMap.get(row.id) || 0,
  }));

  const activeReports = allReports.filter((row) => ['pending', 'diproses'].includes(row.status));
  const priorityCounts = (priorityRows || [])
    .map((priority) => [
      priority.name,
      activeReports.filter((row) => row.priority_id === priority.id).length,
    ])
    .filter(([, count]) => count > 0);

  const stats = [
    ['Pending', pending, 'Belum diproses', 'clock', 'bg-amber-100 text-amber-700', '/sarpras/reports?status=pending'],
    ['Diproses', processing, 'Sedang dikerjakan', 'sparkles', 'bg-blue-100 text-blue-700', '/sarpras/reports?status=diproses'],
    ['Perlu Tinjauan', needsReview, 'Dugaan duplikat', 'shield', 'bg-rose-100 text-rose-700', '/sarpras/reports?review=1'],
    ['Belum Prioritas', unassigned, 'Pending tanpa prioritas', 'tag', 'bg-purple-100 text-purple-700', '/sarpras/reports?status=pending'],
    ['Selesai Bulan Ini', completedThisMonth, 'Sudah diperbaiki', 'check', 'bg-emerald-100 text-emerald-700', '/sarpras/reports?status=selesai'],
  ];

  return (
    <PageShell
      title="Dashboard Sarpras"
      subtitle="Antrean kerja dan tinjauan laporan"
      success={params.success}
      error={params.error}
      actions={
        <Link href="/sarpras/reports" className="btn-primary btn-sm">
          <Icon name="list" className="h-4 w-4" /> Semua Laporan
        </Link>
      }
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {stats.map(([label, value, hint, icon, color, href]) => (
            <Link
              key={label}
              href={href}
              className="card transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="card-body">
                <div className="flex items-center justify-between">
                  <span className={`grid h-10 w-10 place-items-center rounded-xl ${color}`}>
                    <Icon name={icon} className="h-5 w-5" />
                  </span>
                  <span className="text-2xl font-black text-slate-900">{value}</span>
                </div>
                <p className="mt-3 text-sm font-semibold text-slate-700">{label}</p>
                <p className="text-xs text-slate-400">{hint}</p>
              </div>
            </Link>
          ))}
        </div>

        {needsReview > 0 && (
          <div className="card border-rose-200">
            <div className="card-header bg-rose-50/60">
              <div className="flex items-center gap-2">
                <Icon name="shield" className="h-5 w-5 text-rose-600" />
                <div>
                  <h2 className="font-semibold text-slate-900">Menunggu keputusan duplikat</h2>
                  <p className="text-xs text-slate-500">
                    {needsReview} laporan tidak dapat diproses sebelum ditinjau.
                  </p>
                </div>
              </div>
              <Link href="/sarpras/review" className="btn-danger btn-sm">
                Buka Antrean Tinjauan
              </Link>
            </div>

            {reviewPreview.length > 0 && (
              <ul className="divide-y divide-slate-100">
                {reviewPreview.map((report) => (
                  <li key={report.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                    <span className="font-mono text-xs font-bold text-rose-600">
                      {report.ticket_no}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm text-slate-600">
                      {report.description}
                    </span>
                    <span className="text-xs text-slate-400">
                      {report.facility?.name} · {report.facility?.location?.name}
                    </span>
                    <Link href={`/sarpras/review/${report.id}`} className="btn-secondary btn-sm">
                      Tinjau
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
          <div className="card">
            <div className="card-header">
              <div>
                <h2 className="font-semibold text-slate-900">Laporan terbaru</h2>
                <p className="text-xs text-slate-500">
                  Enam laporan terakhir dari seluruh pelapor.
                </p>
              </div>
              <Link href="/sarpras/reports" className="btn-ghost btn-sm">
                Lihat semua
              </Link>
            </div>

            {latest.length === 0 ? (
              <div className="px-6 py-14 text-center text-sm text-slate-500">
                Belum ada laporan masuk.
              </div>
            ) : (
              <div className="table-wrap">
                <table className="table-base">
                  <thead>
                    <tr>
                      <th>Laporan</th>
                      <th>Fasilitas</th>
                      <th>Status</th>
                      <th>Prioritas</th>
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
                          <p className="text-[11px] text-slate-400">{report.reporter?.name}</p>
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
                        <td className="text-sm text-slate-600">{report.priority?.name || '—'}</td>
                        <td className="text-right">
                          <Link href={`/sarpras/reports/${report.id}`} className="btn-ghost btn-sm">
                            Kelola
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
                <h2 className="font-semibold text-slate-900">Beban per prioritas</h2>
              </div>
              <div className="card-body">
                {priorityCounts.length === 0 ? (
                  <p className="text-sm text-slate-500">Tidak ada laporan aktif.</p>
                ) : (
                  <div className="space-y-3">
                    {priorityCounts.map(([name, count]) => (
                      <div
                        key={name}
                        className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5"
                      >
                        <span className="text-sm text-slate-600">{name}</span>
                        <span className="text-sm font-bold text-slate-900">{count}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
