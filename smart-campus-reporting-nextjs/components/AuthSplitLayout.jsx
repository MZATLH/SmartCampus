import Link from 'next/link';
import { BrandLogo } from './Logo';

export default function AuthSplitLayout({ activeTab = 'login', children }) {
  return (
    <div className="flex min-h-screen bg-white">
      {/* Left Hero Panel */}
      <div className="relative hidden w-5/12 flex-col justify-between overflow-hidden bg-[#153363] p-10 text-white lg:flex xl:w-[44%]">
        {/* Subtle geometric shapes matching the design */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[#1e4a8a]/50"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 -left-16 h-72 w-72 rounded-full bg-[#1e4a8a]/40"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-16 right-12 h-24 w-24 rounded-2xl border border-white/10 bg-white/[0.03]"
        />

        <div className="relative z-10">
          <Link href="/" className="inline-block">
            <BrandLogo variant="dark" subtitle="Portal Fasilitas Kampus" size={38} />
          </Link>
        </div>

        <div className="relative z-10 my-auto max-w-md py-12">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-xs font-semibold text-blue-100">
            <span className="h-1.5 w-1.5 rounded-full bg-[#9CE314]" />
            Sistem Pelaporan Fasilitas Kampus
          </span>

          <h2 className="mt-6 text-4xl font-extrabold leading-tight tracking-tight text-white">
            Satu portal lapor.
            <span className="block text-[#FACC15]">Untuk fasilitas kampus.</span>
          </h2>

          <p className="mt-4 text-sm leading-relaxed text-blue-100/80">
            Laporkan kerusakan proyektor, AC, jaringan Wi-Fi, hingga fasilitas ruang kelas di
            lingkungan kampus dengan cepat, transparan, dan terpantau hingga tuntas.
          </p>
        </div>

        <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-5 text-xs text-blue-200/70">
          <span>Smart Campus Reporting</span>
          <Link href="/laporan" className="font-medium text-blue-100 hover:text-white hover:underline">
            Lihat Laporan Publik
          </Link>
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="flex flex-1 flex-col justify-center px-6 py-10 sm:px-12 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <Link href="/" className="inline-block">
              <BrandLogo variant="light" subtitle="Portal Fasilitas Kampus" size={34} />
            </Link>
          </div>

          {/* Masuk | Daftar Akun Tabs */}
          <div className="mb-7 grid grid-cols-2 border-b border-slate-200">
            <Link
              href="/login"
              className={`border-b-2 pb-3 text-center text-sm font-semibold transition ${
                activeTab === 'login'
                  ? 'border-[#153363] text-[#153363]'
                  : 'border-transparent text-slate-400 hover:text-slate-600'
              }`}
            >
              Masuk
            </Link>
            <Link
              href="/register"
              className={`border-b-2 pb-3 text-center text-sm font-semibold transition ${
                activeTab === 'register'
                  ? 'border-[#153363] text-[#153363]'
                  : 'border-transparent text-slate-400 hover:text-slate-600'
              }`}
            >
              Daftar Akun
            </Link>
          </div>

          {children}

          <div className="mt-8 flex items-center justify-between text-xs text-slate-400 lg:hidden">
            <Link href="/laporan" className="font-semibold text-[#153363] hover:underline">
              Lihat laporan publik
            </Link>
            <Link href="/" className="hover:underline">
              Beranda
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
