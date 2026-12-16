import Link from 'next/link';
import Icon from '@/components/Icon';
import Flash from '@/components/Flash';
import AuthSplitLayout from '@/components/AuthSplitLayout';
import { registerAction } from '@/app/actions/auth';

export const metadata = { title: 'Daftar' };

export default async function RegisterPage({ searchParams }) {
  const params = await searchParams;

  return (
    <AuthSplitLayout activeTab="register">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Buat Akun Baru</h1>
        <p className="mt-1.5 text-sm text-slate-500">
          Akun baru otomatis terdaftar sebagai Pelapor fasilitas kampus.
        </p>

        <div className="mt-5">
          <Flash success={params?.success} error={params?.error} />
        </div>

        <form action={registerAction} className="mt-6 space-y-4">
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
            Daftar Akun <Icon name="arrow-right" className="h-4 w-4" />
          </button>
        </form>

        <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
          Sudah memiliki akun?{' '}
          <Link href="/login" className="font-semibold text-[#153363] hover:underline">
            Masuk di sini
          </Link>
        </div>
      </div>
    </AuthSplitLayout>
  );
}
