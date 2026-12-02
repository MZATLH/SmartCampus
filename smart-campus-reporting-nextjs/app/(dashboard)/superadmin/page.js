import Link from 'next/link';
import PageShell from '@/components/PageShell';
import Icon from '@/components/Icon';
import StatusBadge from '@/components/StatusBadge';
import DashboardChart from '@/components/Chart';
import { requireUser } from '@/lib/auth';
import { getCategories, getLocations } from '@/lib/data';
import { getStatistics } from '@/lib/statistics';
import { STATUS_ORDER } from '@/lib/constants';

export const metadata = { title: 'Statistik & Analitik' };

export default async function SuperadminDashboard({ searchParams }) {
  await requireUser('superadmin');
  const params = (await searchParams) || {};

  const [stats, categories, locations] = await Promise.all([
    getStatistics({
      from: params.from || '',
      to: params.to || '',
      categoryId: params.category_id || '',
      locationId: params.location_id || '',
    }),
    getCategories(),
    getLocations(),
  ]);

  const hasFilters = ['from', 'to', 'category_id', 'location_id'].some((key) => params[key]);

  const cards = [
    ['Total Laporan', stats.total, 'Termasuk yang digabung', 'list', 'bg-indigo-100 text-indigo-700'],
    ['Laporan Unik', stats.unique, 'Tidak termasuk Digabung', 'check', 'bg-emerald-100 text-emerald-700'],
    ['Aktif', stats.active, 'Pending + Diproses', 'clock', 'bg-amber-100 text-amber-700'],
    [
      'Duplikat Dicegah',
      stats.duplicates_prevented,
      'Tidak membuat tiket baru',
      'shield',
      'bg-rose-100 text-rose-700',
    ],
  ];

  const summary = [
    ['Dugaan Duplikat', stats.suspected, 'Perlu tinjauan manusia'],
    ['Cek AI Gagal', stats.ai_failed, 'Pemeriksaan tidak selesai'],
    ['Pendukung', stats.supporters, 'Total dukungan tercatat'],
    [
      'Akurasi Tinjauan',
      stats.review_accuracy !== null ? `${stats.review_accuracy}%` : '—',
      'Digabung / total tinjauan',
    ],
    [
      'Rata-rata Penyelesaian',
      stats.avg_completion_hours !== null ? `${stats.avg_completion_hours} jam` : '—',
      'Dari dibuat sampai selesai',
    ],
    [
      'Rata-rata Rating',
      stats.avg_rating !== null ? `${stats.avg_rating}/5` : '—',
      'Dari feedback pelapor',
    ],
    ['Total Pemeriksaan', stats.total_checks, 'Semua panggilan cek duplikat'],
  ];

  return (
    <PageShell
      title="Statistik & Analitik"
      subtitle="Indikator kinerja penanganan fasilitas"
      success={params.success}
      error={params.error}
      actions={
        <Link href="/superadmin/duplicate-checks" className="btn-secondary btn-sm">
          <Icon name="sparkles" className="h-4 w-4" /> Audit Cek AI
        </Link>
      }
    >
      <div className="space-y-6">
        <form method="GET" action="/superadmin" className="card">
          <div className="card-body grid gap-3 md:grid-cols-2 xl:grid-cols-5">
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
            <div>
              <label className="label" htmlFor="category_id">
                Kategori
              </label>
              <select
                id="category_id"
                name="category_id"
                className="input"
                defaultValue={params.category_id || ''}
              >
                <option value="">Semua kategori</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="location_id">
                Lokasi
              </label>
              <select
                id="location_id"
                name="location_id"
                className="input"
                defaultValue={params.location_id || ''}
              >
                <option value="">Semua lokasi</option>
                {locations.map((location) => (
                  <option key={location.id} value={location.id}>
                    {location.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end gap-2">
              <button type="submit" className="btn-primary btn-sm">
                <Icon name="filter" className="h-4 w-4" /> Terapkan
              </button>
              {hasFilters && (
                <Link href="/superadmin" className="btn-ghost btn-sm">
                  Reset
                </Link>
              )}
            </div>
          </div>
        </form>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map(([label, value, hint, icon, color]) => (
            <div key={label} className="card">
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
            </div>
          ))}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {summary.map(([label, value, hint]) => (
            <div key={label} className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                {label}
              </p>
              <p className="mt-1 text-xl font-black text-slate-900">{value}</p>
              <p className="text-[11px] text-slate-400">{hint}</p>
            </div>
          ))}
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          <div className="card">
            <div className="card-header">
              <h2 className="font-semibold text-slate-900">Laporan per bulan</h2>
              <span className="text-xs text-slate-400">6 bulan terakhir</span>
            </div>
            <div className="card-body">
              <div className="h-72">
                <DashboardChart
                  type="line"
                  labels={stats.per_month.map((row) => row.label)}
                  values={stats.per_month.map((row) => row.total)}
                  label="Laporan"
                />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="font-semibold text-slate-900">Distribusi status</h2>
            </div>
            <div className="card-body">
              <div className="h-72">
                <DashboardChart
                  type="doughnut"
                  labels={STATUS_ORDER.map((status) =>
                    status === 'pending'
                      ? 'Pending'
                      : status === 'diproses'
                        ? 'Diproses'
                        : status === 'selesai'
                          ? 'Selesai'
                          : status === 'closed'
                            ? 'Closed'
                            : 'Digabung',
                  )}
                  values={STATUS_ORDER.map((status) => stats.status_counts[status] || 0)}
                  label="Laporan"
                />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="font-semibold text-slate-900">Laporan per kategori</h2>
            </div>
            <div className="card-body">
              <div className="h-72">
                <DashboardChart
                  type="bar"
                  labels={stats.per_category.map((row) => row.label)}
                  values={stats.per_category.map((row) => row.total)}
                  label="Laporan"
                />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="font-semibold text-slate-900">Laporan per lokasi</h2>
            </div>
            <div className="card-body">
              <div className="h-72">
                <DashboardChart
                  type="bar"
                  labels={stats.per_location.map((row) => row.label)}
                  values={stats.per_location.map((row) => row.total)}
                  label="Laporan"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          <div className="card">
            <div className="card-header">
              <h2 className="font-semibold text-slate-900">Prioritas laporan</h2>
            </div>
            <div className="table-wrap">
              <table className="table-base">
                <thead>
                  <tr>
                    <th>Prioritas</th>
                    <th className="text-right">Jumlah</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.priority_counts.length === 0 ? (
                    <tr>
                      <td colSpan={2} className="text-center text-slate-500">
                        Belum ada data.
                      </td>
                    </tr>
                  ) : (
                    stats.priority_counts.map((row) => (
                      <tr key={row.label}>
                        <td className="text-slate-600">{row.label}</td>
                        <td className="text-right font-semibold text-slate-900">{row.total}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="font-semibold text-slate-900">Ringkasan status</h2>
            </div>
            <div className="table-wrap">
              <table className="table-base">
                <thead>
                  <tr>
                    <th>Status</th>
                    <th className="text-right">Jumlah</th>
                  </tr>
                </thead>
                <tbody>
                  {STATUS_ORDER.map((status) => (
                    <tr key={status}>
                      <td>
                        <StatusBadge status={status} />
                      </td>
                      <td className="text-right font-semibold text-slate-900">
                        {stats.status_counts[status] || 0}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
