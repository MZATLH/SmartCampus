import PageShell from '@/components/PageShell';
import Icon from '@/components/Icon';
import Pagination from '@/components/Pagination';
import { requireUser } from '@/lib/auth';
import { getNotifications } from '@/lib/data';
import { timeAgo } from '@/lib/format';
import { markAllReadAction, markReadAction } from '@/app/actions/notifications';

export const metadata = { title: 'Notifikasi' };

export default async function NotificationsPage({ searchParams }) {
  const user = await requireUser();
  const params = (await searchParams) || {};
  const page = Math.max(1, Number(params.page || 1));
  const result = await getNotifications(user.id, { page, perPage: 20 });

  return (
    <PageShell
      title="Notifikasi"
      subtitle="Semua pemberitahuan untuk akun Anda"
      success={params.success}
      error={params.error}
      actions={
        <form action={markAllReadAction}>
          <button type="submit" className="btn-secondary btn-sm">
            Tandai semua dibaca
          </button>
        </form>
      }
    >
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="font-semibold text-slate-900">Kotak Masuk</h2>
            <p className="text-xs text-slate-500">
              Notifikasi in-app dikirim otomatis saat status laporan berubah.
            </p>
          </div>
          <span className="badge bg-slate-100 text-slate-700 ring-slate-200">
            {result.total} notifikasi
          </span>
        </div>

        {result.items.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400">
              <Icon name="bell" className="h-6 w-6" />
            </span>
            <p className="mt-4 font-semibold text-slate-700">Belum ada notifikasi</p>
            <p className="mt-1 text-sm text-slate-500">
              Pemberitahuan akan muncul di sini setelah ada aktivitas pada laporan Anda.
            </p>
          </div>
        ) : (
          <>
            <ul className="divide-y divide-slate-100">
              {result.items.map((notification) => (
                <li
                  key={notification.id}
                  className={`flex items-start gap-4 px-5 py-4 ${
                    notification.read_at ? '' : 'bg-indigo-50/40'
                  }`}
                >
                  <span
                    className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl ${
                      notification.read_at
                        ? 'bg-slate-100 text-slate-400'
                        : 'bg-indigo-100 text-indigo-600'
                    }`}
                  >
                    <Icon name="bell" className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-slate-800">{notification.title}</p>
                      {!notification.read_at && (
                        <span className="badge bg-indigo-100 text-indigo-700 ring-indigo-200">
                          Baru
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm leading-relaxed text-slate-600">
                      {notification.body}
                    </p>
                    <p className="mt-1.5 text-[11px] font-medium uppercase tracking-wide text-slate-400">
                      {timeAgo(notification.created_at)}
                      {notification.report && ` · ${notification.report.ticket_no}`}
                    </p>
                  </div>
                  <div className="flex flex-col gap-1">
                    <form action={markReadAction}>
                      <input type="hidden" name="id" value={notification.id} />
                      <button type="submit" className="btn-ghost btn-sm">
                        Buka
                      </button>
                    </form>
                  </div>
                </li>
              ))}
            </ul>

            <div className="border-t border-slate-100 px-5 py-4">
              <Pagination
                page={result.page}
                total={result.total}
                perPage={result.perPage}
                basePath="/notifications"
              />
            </div>
          </>
        )}
      </div>
    </PageShell>
  );
}
