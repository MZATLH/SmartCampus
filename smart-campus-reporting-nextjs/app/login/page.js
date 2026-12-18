import Link from 'next/link';
import Icon from '@/components/Icon';
import Flash from '@/components/Flash';
import AuthSplitLayout from '@/components/AuthSplitLayout';
import { loginAction } from '@/app/actions/auth';

export const metadata = { title: 'Masuk' };

export default async function LoginPage({ searchParams }) {
  const params = await searchParams;

  return (
    <AuthSplitLayout activeTab="login">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Masuk ke Akun Anda</h1>
        <p className="mt-1.5 text-sm text-slate-500">
          Gunakan username dan kata sandi akun Anda untuk mengakses portal.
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
              placeholder="Masukkan username Anda"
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
              placeholder="Masukkan kata sandi"
              required
              autoComplete="current-password"
            />
          </div>

          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                name="remember"
                value="1"
                className="h-4 w-4 rounded border-slate-300 text-[#153363] focus:ring-[#153363]"
              />
              Ingat saya
            </label>
          </div>

          <button type="submit" className="btn-primary w-full">
            Masuk <Icon name="arrow-right" className="h-4 w-4" />
          </button>
        </form>

        <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
          Belum punya akun?{' '}
          <Link href="/register" className="font-semibold text-[#153363] hover:underline">
            Daftar akun baru sebagai Pelapor
          </Link>
        </div>
      </div>
    </AuthSplitLayout>
  );
}
