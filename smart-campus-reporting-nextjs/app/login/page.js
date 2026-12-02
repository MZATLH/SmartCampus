import Link from 'next/link';
import Icon from '@/components/Icon';
import Flash from '@/components/Flash';
import { loginAction } from '@/app/actions/auth';

export const metadata = { title: 'Masuk' };

export default async function LoginPage({ searchParams }) {
  const params = await searchParams;

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
      <div className="w-full max-w-md">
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
            <h1 className="text-xl font-black text-slate-900">Masuk</h1>
            <p className="mt-1 text-sm text-slate-500">
              Gunakan username dan kata sandi akun Anda.
            </p>

            <div className="mt-5">
              <Flash success={params?.success} error={params?.error} />
            </div>

            <form action={loginAction} className="mt-6 space-y-5">
              <div>
                <label htmlFor="username" className="label">
                  Username
                </label>
                <input
                  id="username"
                  name="username"
                  type="text"
                  className="input"
                  required
                  autoFocus
                  autoComplete="username"
                />
              </div>

              <div>
                <label htmlFor="password" className="label">
                  Kata Sandi
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  className="input"
                  required
                  autoComplete="current-password"
                />
              </div>

              <label className="flex items-center gap-2 text-sm text-slate-600">
                <input
                  type="checkbox"
                  name="remember"
                  value="1"
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                Ingat saya
              </label>

              <button type="submit" className="btn-primary w-full">
                Masuk <Icon name="arrow-right" className="h-4 w-4" />
              </button>
            </form>

            <p className="mt-5 text-center text-sm text-slate-500">
              Belum punya akun?{' '}
              <Link href="/register" className="font-semibold text-indigo-600 hover:underline">
                Daftar sekarang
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
