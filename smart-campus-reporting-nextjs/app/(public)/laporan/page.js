import Link from 'next/link';
import Flash from '@/components/Flash';
import Icon from '@/components/Icon';
import Pagination from '@/components/Pagination';
import StatusBadge from '@/components/StatusBadge';
import { getCurrentUser } from '@/lib/auth';
import { getCategories, getPublicReports } from '@/lib/data';
import { db } from '@/lib/supabase';
import { formatDate } from '@/lib/format';

export const metadata = { title: 'Laporan Publik' };

function tabHref(status, params) {
  const search = new URLSearchParams();
  if (params.q) search.set('q', params.q);
  if (params.category_id) search.set('category_id', params.category_id);
  search.set('status', status);
  return `/laporan?${search.toString()}`;
}

export default async function PublicReportsPage({ searchParams }) {
  const params = (await searchParams) || {};
  const status = ['aktif', 'selesai', 'semua'].includes(params.status)
    ? params.status
    : 'aktif';
  const page = Math.max(1, Number(params.page || 1));

  const [user, categories, result, activeCount, doneCount] = await Promise.all([
    getCurrentUser(),
    getCategories(),
    getPublicReports(
      {
        status,
        q: params.q || '',
        category_id: params.category_id || '',
      },
      { page },
    ),
    db
      .from('reports')
      .select('id', { count: 'exact', head: true })
      .filter('status', 'in', '("pending","diproses")'),
    db
      .from('reports')
      .select('id', { count: 'exact', head: true })
      .filter('status', 'in', '("selesai","closed")'),
  ]);

  const counts = {
    aktif: activeCount.count || 0,
    selesai: doneCount.count || 0,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900">
            Laporan Fasilitas
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Periksa laporan yang sudah ada sebelum mengirim laporan baru.
          </p>
        </div>
        {!user ? (
          <Link href="/login" className="btn-primary btn-sm">
            <Icon name="plus" className="h-4 w-4" /> Masuk untuk Melapor
          </Link>
        ) : user.role_name === 'pelapor' ? (
          <Link href="/pelapor/reports/create" className="btn-primary btn-sm">
            <Icon name="plus" className="h-4 w-4" /> Buat Laporan
          </Link>
        ) : (
          <Link href="/" className="btn-secondary btn-sm">
            Dashboard
          </Link>
        )}
      </div>

      <Flash success={params.success} error={params.error} />

      <div className="card">
        <div className="card-body space-y-4">
          <div className="flex flex-wrap gap-2">
            {[
              ['aktif', 'Aktif', counts.aktif],
              ['selesai', 'Selesai', counts.selesai],
              ['semua', 'Semua', null],
            ].map(([value, label, count]) => (
              <Link
                key={value}
                href={tabHref(value, params)}
                className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${
                  status === value
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {label}
                {count !== null && (
                  <span
                    className={`ml-1 text-xs ${
                      status === value ? 'text-slate-300' : 'text-slate-400'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </Link>
            ))}
          </div>

          <form
            method="GET"
            action="/laporan"
            className="grid gap-2 sm:grid-cols-[1fr_14rem_auto]"
          >
            <input type="hidden" name="status" value={status} />
            <input
              name="q"
              type="search"
              defaultValue={params.q || ''}
              className="input"
              placeholder="Cari laporan, fasilitas, atau lokasi"
            />
            <select name="category_id" className="input" defaultValue={params.category_id || ''}>
              <option value="">Semua kategori</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <button type="submit" className="btn-primary">
                Cari
              </button>
              {(params.q || params.category_id) && (
                <Link href={`/laporan?status=${status}`} className="btn-secondary">
                  Reset
                </Link>
              )}
            </div>
          </form>
        </div>
      </div>

      <div className="card overflow-hidden">
        {result.items.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-sm font-semibold text-slate-700">
              Tidak ada laporan yang cocok.
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Coba kata kunci lain atau kirim laporan baru.
            </p>
          </div>
        ) : (
          <>
            <ul className="divide-y divide-slate-100">
              {result.items.map((report) => (
                <li
                  key={report.id}
                  className="px-5 py-4 transition hover:bg-slate-50/70 sm:px-6"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/laporan/${report.ticket_no}`}
                          className="font-mono text-xs font-bold text-indigo-600 hover:underline"
                        >
                          {report.ticket_no}
                        </Link>
                        <StatusBadge status={report.status} />
                        <span className="text-xs text-slate-400">
                          {report.facility?.category?.name}
                        </span>
                      </div>
                      <p className="mt-2 text-sm font-semibold text-slate-800">
                        {report.facility?.name}
                        <span className="font-normal text-slate-400"> · </span>
                        <span className="font-normal text-slate-600">
                          {report.facility?.location?.name}
                        </span>
                      </p>
                      <p className="mt-1 line-clamp-2 text-sm text-slate-600">
                        {report.description}
                      </p>
                      <p className="mt-2 text-xs text-slate-400">
                        {formatDate(report.created_at)} · {report.supporters_count} pendukung
                      </p>
                    </div>
                    <Link
                      href={`/laporan/${report.ticket_no}`}
                      className="btn-secondary btn-sm shrink-0"
                    >
                      Detail
                    </Link>
                  </div>
                </li>
              ))}
            </ul>

            <div className="border-t border-slate-100 px-5 py-4">
              <Pagination
                page={result.page}
                total={result.total}
                perPage={result.perPage}
                basePath="/laporan"
                params={{
                  status,
                  q: params.q || '',
                  category_id: params.category_id || '',
                }}
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
