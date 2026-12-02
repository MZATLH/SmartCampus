import Link from 'next/link';
import PageShell from '@/components/PageShell';
import Icon from '@/components/Icon';
import { requireUser } from '@/lib/auth';
import { getRoles } from '@/lib/data';
import { ROLE_LABELS } from '@/lib/constants';
import { createAccountAction } from '@/app/actions/admin';

export const metadata = { title: 'Tambah Akun' };

export default async function CreateAccountPage({ searchParams }) {
  await requireUser('superadmin');
  const params = (await searchParams) || {};
  const roles = await getRoles();

  return (
    <PageShell
      title="Tambah Akun"
      subtitle="Buat akun baru untuk Pelapor, Sarpras, atau Superadmin"
      success={params.success}
      error={params.error}
      actions={
        <Link href="/superadmin/accounts" className="btn-secondary btn-sm">
          <Icon name="arrow-left" className="h-4 w-4" /> Kembali
        </Link>
      }
    >
      <div className="mx-auto max-w-2xl">
        <form action={createAccountAction} className="card">
          <div className="card-header">
            <h2 className="font-semibold text-slate-900">Informasi akun</h2>
          </div>
          <div className="card-body space-y-5">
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
                  placeholder="mis. pelapor3"
                  autoComplete="off"
                />
                <p className="mt-1 text-xs text-slate-400">
                  Huruf, angka, garis bawah, atau tanda hubung.
                </p>
              </div>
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
                  placeholder="mis. Siti Mahasiswa"
                />
              </div>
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
                placeholder="nama@kampus.ac.id"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="role_id" className="label">
                  Peran <span className="text-rose-500">*</span>
                </label>
                <select id="role_id" name="role_id" className="input" required defaultValue="">
                  <option value="">Pilih peran…</option>
                  {roles.map((role) => (
                    <option key={role.id} value={role.id}>
                      {ROLE_LABELS[role.name] || role.name}
                    </option>
                  ))}
                </select>
              </div>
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

            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                name="is_active"
                value="1"
                defaultChecked
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              Akun langsung aktif
            </label>
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-100 px-5 py-4">
            <Link href="/superadmin/accounts" className="btn-secondary">
              Batal
            </Link>
            <button type="submit" className="btn-primary">
              Simpan Akun
            </button>
          </div>
        </form>
      </div>
    </PageShell>
  );
}
