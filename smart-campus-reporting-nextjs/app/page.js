import Link from 'next/link';
import { redirect } from 'next/navigation';
import Icon from '@/components/Icon';
import { getCurrentUser } from '@/lib/auth';
import { ROLE_DASHBOARDS } from '@/lib/constants';

export const metadata = { title: 'Smart Campus Reporting' };

export default async function HomePage() {
  const user = await getCurrentUser();
  if (user) redirect(ROLE_DASHBOARDS[user.role_name] || '/login');

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/" className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-600 text-sm font-black text-white">
              SC
            </span>
            <span className="leading-tight">
              <span className="block text-sm font-bold tracking-wide">Smart Campus</span>
              <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                Reporting
              </span>
            </span>
          </Link>

          <nav className="flex items-center gap-2">
            <Link
              href="/laporan"
              className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
            >
              Laporan Publik
            </Link>
            <Link href="/login" className="btn-primary btn-sm">
              Masuk
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex flex-1 items-center">
        <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-600">
              Smart Campus Reporting
            </p>
            <h1 className="mt-4 text-4xl font-black leading-tight tracking-tight text-slate-900 sm:text-5xl">
              Laporkan kerusakan fasilitas kampus dengan cepat.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600">
              Satu laporan yang jelas membantu tim Sarpras menangani kerusakan lebih cepat.
              Periksa laporan yang sudah ada sebelum mengirim laporan baru.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/laporan" className="btn-primary">
                <Icon name="list" className="h-4 w-4" /> Lihat Laporan Publik
              </Link>
              <Link href="/login" className="btn-secondary">
                Masuk untuk Melapor <Icon name="arrow-right" className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-5 text-xs text-slate-400 sm:px-6">
          <p>Smart Campus Reporting</p>
          <p>{new Date().getFullYear()}</p>
        </div>
      </footer>
    </div>
  );
}
