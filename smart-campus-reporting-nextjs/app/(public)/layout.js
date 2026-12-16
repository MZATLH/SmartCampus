import Link from 'next/link';
import { BrandLogo } from '@/components/Logo';
import { getCurrentUser } from '@/lib/auth';
import { ROLE_DASHBOARDS } from '@/lib/constants';

export default async function PublicLayout({ children }) {
  const user = await getCurrentUser();

  return (
    <div className="min-h-full bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/" className="inline-block">
            <BrandLogo variant="light" subtitle="Portal Fasilitas Kampus" size={34} />
          </Link>

          <nav className="flex items-center gap-1 sm:gap-2">
            <Link
              href="/laporan"
              className="rounded-lg px-3 py-2 text-sm font-semibold text-[#153363] hover:bg-slate-100"
            >
              Laporan Publik
            </Link>
            {user ? (
              <Link
                href={ROLE_DASHBOARDS[user.role_name] || '/'}
                className="hidden rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 sm:block"
              >
                Dashboard
              </Link>
            ) : (
              <Link href="/login" className="btn-primary btn-sm">
                Masuk
              </Link>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-5 text-xs text-slate-400 sm:px-6">
          <p>Smart Campus Reporting</p>
          <p>{new Date().getFullYear()}</p>
        </div>
      </footer>
    </div>
  );
}
