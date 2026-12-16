import Link from 'next/link';
import { redirect } from 'next/navigation';
import Icon from '@/components/Icon';
import { BrandLogo } from '@/components/Logo';
import { getCurrentUser } from '@/lib/auth';
import { ROLE_DASHBOARDS } from '@/lib/constants';

export const metadata = { title: 'Smart Campus Reporting' };

export default async function HomePage() {
  const user = await getCurrentUser();
  if (user) redirect(ROLE_DASHBOARDS[user.role_name] || '/login');

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/" className="inline-block">
            <BrandLogo variant="light" subtitle="Portal Fasilitas Kampus" size={34} />
          </Link>

          <nav className="flex items-center gap-2">
            <Link
              href="/laporan"
              className="rounded-xl px-3.5 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-[#153363]"
            >
              Laporan Publik
            </Link>
            <Link href="/login" className="btn-primary btn-sm">
              Masuk
            </Link>
          </nav>
        </div>
      </header>

      <main className="relative flex flex-1 items-center overflow-hidden bg-[#153363] text-white">
        {/* Subtle geometric shapes matching the login interface */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-20 h-80 w-80 rounded-full bg-[#1e4a8a]/50"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-20 h-96 w-96 rounded-full bg-[#1e4a8a]/40"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-16 right-16 hidden h-28 w-28 rounded-2xl border border-white/10 bg-white/[0.03] md:block"
        />

        <div className="relative z-10 mx-auto w-full max-w-6xl px-4 py-20 sm:px-6">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-xs font-semibold text-blue-100">
              <span className="h-1.5 w-1.5 rounded-full bg-[#9CE314]" />
              Sistem Pelaporan Fasilitas Kampus
            </span>

            <h1 className="mt-6 text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl">
              Laporkan kerusakan fasilitas
              <span className="block text-[#FACC15]">kampus dengan cepat.</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-blue-100/85">
              Satu laporan yang jelas membantu tim Sarpras menangani kerusakan lebih cepat.
              Periksa laporan yang sudah ada sebelum mengirim laporan baru.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/laporan"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FACC15] px-5 py-3 text-sm font-bold text-[#0D122B] shadow-sm transition hover:bg-[#eab308]"
              >
                <Icon name="list" className="h-4 w-4" /> Lihat Laporan Publik
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
              >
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
