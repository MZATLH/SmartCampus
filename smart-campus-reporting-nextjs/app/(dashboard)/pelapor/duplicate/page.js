import Link from 'next/link';
import PageShell from '@/components/PageShell';
import StatusBadge from '@/components/StatusBadge';
import Icon from '@/components/Icon';
import { requireUser } from '@/lib/auth';
import { getDuplicateCheck } from '@/lib/data';
import { isSubscribed } from '@/lib/reports';
import { formatLongDateTime } from '@/lib/format';
import { subscribeReportAction } from '@/app/actions/reports';

export const metadata = { title: 'Laporan Serupa' };

export default async function DuplicateReportPage({ searchParams }) {
  const user = await requireUser('pelapor');
  const params = (await searchParams) || {};
  const check = params.check ? await getDuplicateCheck(params.check) : null;
  const parent = check?.matchedReport || null;
  const subscribed = parent ? await isSubscribed(parent.id, user.id) : false;
  const active = parent && ['pending', 'diproses'].includes(parent.status);

  return (
    <PageShell
      title="Laporan Serupa"
      subtitle="Laporan baru tidak dibuat agar tidak terjadi duplikasi"
      success={params.success}
      error={params.error}
    >
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <h1 className="text-xl font-black text-slate-900">Laporan serupa sudah ada</h1>
          <p className="mt-1 text-sm text-slate-500">
            Laporan baru tidak dibuat agar tidak terjadi duplikasi.
          </p>
        </div>

        {parent ? (
          <>
            <div className="card overflow-hidden">
              <div className="border-b border-slate-100 px-5 py-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/laporan/${parent.ticket_no}`}
                    className="font-mono text-xs font-bold text-indigo-600 hover:underline"
                  >
                    {parent.ticket_no}
                  </Link>
                  <StatusBadge status={parent.status} />
                </div>
                <h2 className="mt-2 font-semibold text-slate-900">{parent.facility?.name}</h2>
                <p className="text-sm text-slate-500">
                  {parent.facility?.location?.name} · {parent.location_detail}
                </p>
              </div>
              <div className="card-body space-y-4">
                <p className="text-sm leading-relaxed text-slate-700">{parent.description}</p>
                <p className="text-xs text-slate-400">
                  Dilaporkan {formatLongDateTime(parent.created_at)}
                </p>
              </div>
            </div>

            <div className="card">
              <div className="card-body flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-800">
                    Beri tahu saya saat laporan ini selesai
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Notifikasi akan dikirim ke akun Anda setelah perbaikan selesai.
                  </p>
                </div>

                {!active ? (
                  <span className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-500">
                    Laporan sudah selesai
                  </span>
                ) : subscribed ? (
                  <span className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
                    Notifikasi aktif
                  </span>
                ) : (
                  <form action={subscribeReportAction}>
                    <input type="hidden" name="report_id" value={parent.id} />
                    <input
                      type="hidden"
                      name="return_to"
                      value={`/pelapor/duplicate?check=${check.id}`}
                    />
                    <button type="submit" className="btn-primary btn-sm">
                      Aktifkan Notifikasi
                    </button>
                  </form>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <Link href="/pelapor/reports/create" className="btn-secondary btn-sm">
                <Icon name="arrow-left" className="h-4 w-4" /> Kembali
              </Link>
              <Link href={`/laporan/${parent.ticket_no}`} className="btn-ghost btn-sm">
                Lihat Laporan <Icon name="arrow-right" className="h-4 w-4" />
              </Link>
            </div>
          </>
        ) : (
          <div className="card">
            <div className="card-body">
              <p className="text-sm text-slate-600">
                Laporan serupa tidak lagi tersedia. Silakan kembali ke formulir laporan.
              </p>
              <Link href="/pelapor/reports/create" className="btn-primary btn-sm mt-4">
                Kembali
              </Link>
            </div>
          </div>
        )}
      </div>
    </PageShell>
  );
}
