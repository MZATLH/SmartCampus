import Link from 'next/link';
import Icon from '@/components/Icon';
import Flash from '@/components/Flash';
import { registerAction } from '@/app/actions/auth';

export const metadata = { title: 'Daftar' };

export default async function RegisterPage({ searchParams }) {
  const params = await searchParams;

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
      <div className="w-full max-w-lg">
        <Link href="/" className="mx-auto mb-6 flex w-fit items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-600 text-sm font-black text-white">
            SC
          </span>
          <span className="leading-tight">
            <span className="block text-sm font-bold text-slate-900">Smart Campus Reporting</span>
            <span className="block text-xs text-slate-500">Laporan fasilitas kampus</span>
          </span>
        </Link>

        <div className="card">
          <div className="card-body">
            <h1 className="text-xl font-black text-slate-900">Buat akun baru</h1>
            <p className="mt-1 text-sm text-slate-500">
              Akun baru otomatis terdaftar sebagai Pelapor.
            </p>

            <div className="mt-5">
              <Flash success={params?.success} error={params?.error} />
            </div>

            <form action={registerAction} className="mt-6 space-y-5">
              <div>
                <label htmlFor="name" className="label">
                  Nama lengkap <span className="text-rose-500">*</span>
                </label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  className="input"
                  required
                  autoFocus
                  autoComplete="name"
                  placeholder="mis. Siti Mahasiswa"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="username" className="label">
                    Username <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="username"
                    name="username"
                    type="text"
                    className="input"
                    required
                    autoComplete="username"
                    placeholder="mis. siti_mhs"
                  />
                  <p className="mt-1 text-xs text-slate-400">
                    Huruf, angka, garis bawah, atau tanda hubung.
                  </p>
                </div>
                <div>
                  <label htmlFor="email" className="label">
                    Email <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    className="input"
                    required
                    autoComplete="email"
                    placeholder="nama@kampus.ac.id"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="password" className="label">
                    Kata sandi <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    className="input"
                    required
                    minLength={8}
                    autoComplete="new-password"
                  />
                  <p className="mt-1 text-xs text-slate-400">Minimal 8 karakter.</p>
                </div>
                <div>
                  <label htmlFor="password_confirmation" className="label">
                    Ulangi kata sandi <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="password_confirmation"
                    name="password_confirmation"
                    type="password"
                    className="input"
                    required
                    minLength={8}
                    autoComplete="new-password"
                  />
                </div>
              </div>

              <button type="submit" className="btn-primary w-full">
                Buat Akun <Icon name="arrow-right" className="h-4 w-4" />
              </button>
            </form>

            <p className="mt-5 text-center text-sm text-slate-500">
              Sudah punya akun?{' '}
              <Link href="/login" className="font-semibold text-indigo-600 hover:underline">
                Masuk
              </Link>
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between text-xs text-slate-500">
          <Link href="/laporan" className="font-semibold text-indigo-600 hover:underline">
            Lihat laporan publik
          </Link>
          <Link href="/" className="hover:underline">
            Beranda
          </Link>
        </div>
      </div>
    </div>
  );
}
