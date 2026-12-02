import Link from 'next/link';
import { notFound } from 'next/navigation';
import PageShell from '@/components/PageShell';
import Icon from '@/components/Icon';
import { requireUser } from '@/lib/auth';
import { getRoles, getUserById } from '@/lib/data';
import { ROLE_LABELS } from '@/lib/constants';
import { updateAccountAction } from '@/app/actions/admin';

export const metadata = { title: 'Edit Akun' };

export default async function EditAccountPage({ params, searchParams }) {
  const actor = await requireUser('superadmin');
  const { id } = await params;
  const query = (await searchParams) || {};

  const [account, roles] = await Promise.all([getUserById(id), getRoles()]);
  if (!account) notFound();

  const self = account.id === actor.id;

  return (
    <PageShell
      title="Edit Akun"
      subtitle={`${account.name} · @${account.username}`}
      success={query.success}
      error={query.error}
      actions={
        <Link href="/superadmin/accounts" className="btn-secondary btn-sm">
          <Icon name="arrow-left" className="h-4 w-4" /> Kembali
        </Link>
      }
    >
      <div className="mx-auto max-w-2xl">
        <form action={updateAccountAction} className="card">
          <input type="hidden" name="account_id" value={account.id} />
          <div className="card-header">
            <h2 className="font-semibold text-slate-900">Informasi akun</h2>
            {self && (
              <span className="badge bg-indigo-50 text-indigo-700 ring-indigo-200">
                Akun Anda
              </span>
            )}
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
                  defaultValue={account.username}
                  className="input"
                  required
                  autoComplete="off"
                />
              </div>
              <div>
                <label htmlFor="name" className="label">
                  Nama lengkap <span className="text-rose-500">*</span>
                </label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  defaultValue={account.name}
                  className="input"
                  required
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
                defaultValue={account.email}
                className="input"
                required
              />
            </div>

            <div>
              <label htmlFor="role_id" className="label">
                Peran <span className="text-rose-500">*</span>
              </label>
              <select
                id="role_id"
                name="role_id"
                className="input"
                required
                defaultValue={account.role_id}
                disabled={self}
              >
                {roles.map((role) => (
                  <option key={role.id} value={role.id}>
                    {ROLE_LABELS[role.name] || role.name}
                  </option>
                ))}
              </select>
              {self && (
                <>
                  <input type="hidden" name="role_id" value={account.role_id} />
                  <p className="mt-1 text-xs text-slate-400">
                    Anda tidak dapat mengubah peran akun sendiri.
                  </p>
                </>
              )}
            </div>

            <div className="rounded-xl border border-dashed border-slate-300 p-4">
              <p className="text-sm font-semibold text-slate-700">
                Ganti kata sandi (opsional)
              </p>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="password" className="label">
                    Kata sandi baru
                  </label>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    className="input"
                    minLength={8}
                    autoComplete="new-password"
                  />
                </div>
                <div>
                  <label htmlFor="password_confirmation" className="label">
                    Ulangi kata sandi
                  </label>
                  <input
                    id="password_confirmation"
                    name="password_confirmation"
                    type="password"
                    className="input"
                    minLength={8}
                    autoComplete="new-password"
                  />
                </div>
              </div>
              <p className="mt-2 text-xs text-slate-400">
                Biarkan kosong bila tidak ingin mengganti kata sandi.
              </p>
            </div>

            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                name="is_active"
                value="1"
                defaultChecked={account.is_active}
                disabled={self}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              Akun aktif
            </label>
            {self && <input type="hidden" name="is_active" value="1" />}
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-100 px-5 py-4">
            <Link href="/superadmin/accounts" className="btn-secondary">
              Batal
            </Link>
            <button type="submit" className="btn-primary">
              Simpan Perubahan
            </button>
          </div>
        </form>
      </div>
    </PageShell>
  );
}
