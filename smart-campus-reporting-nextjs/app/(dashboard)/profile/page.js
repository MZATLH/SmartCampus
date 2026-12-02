import PageShell from '@/components/PageShell';
import { requireUser } from '@/lib/auth';
import { ROLE_LABELS } from '@/lib/constants';
import { formatDate } from '@/lib/format';
import { updatePasswordAction, updateProfileAction } from '@/app/actions/profile';

export const metadata = { title: 'Profil' };

export default async function ProfilePage({ searchParams }) {
  const user = await requireUser();
  const params = (await searchParams) || {};

  return (
    <PageShell
      title="Profil"
      subtitle="Kelola informasi akun dan kata sandi"
      success={params.success}
      error={params.error}
    >
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="font-semibold text-slate-900">Informasi profil</h2>
              <p className="text-xs text-slate-500">
                {ROLE_LABELS[user.role_name] || user.role_name} · bergabung{' '}
                {formatDate(user.created_at)}
              </p>
            </div>
            <span className="badge bg-indigo-50 text-indigo-700 ring-indigo-200">
              @{user.username}
            </span>
          </div>
          <form action={updateProfileAction}>
            <div className="card-body space-y-4">
              <div>
                <label htmlFor="name" className="label">
                  Nama lengkap
                </label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  defaultValue={user.name}
                  className="input"
                  required
                />
              </div>
              <div>
                <label htmlFor="email" className="label">
                  Email
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  defaultValue={user.email}
                  className="input"
                  required
                />
              </div>
              <div>
                <label htmlFor="username-display" className="label">
                  Username
                </label>
                <input
                  id="username-display"
                  type="text"
                  defaultValue={user.username}
                  className="input bg-slate-50 text-slate-500"
                  disabled
                />
                <p className="mt-1 text-xs text-slate-400">
                  Username tidak dapat diubah sendiri. Hubungi Superadmin bila perlu.
                </p>
              </div>
            </div>
            <div className="flex justify-end border-t border-slate-100 px-5 py-4">
              <button type="submit" className="btn-primary">
                Simpan Profil
              </button>
            </div>
          </form>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="font-semibold text-slate-900">Ganti kata sandi</h2>
              <p className="text-xs text-slate-500">Gunakan kata sandi yang kuat dan unik.</p>
            </div>
          </div>
          <form action={updatePasswordAction}>
            <div className="card-body space-y-4">
              <div>
                <label htmlFor="current_password" className="label">
                  Kata sandi saat ini
                </label>
                <input
                  id="current_password"
                  name="current_password"
                  type="password"
                  className="input"
                  required
                  autoComplete="current-password"
                />
              </div>
              <div>
                <label htmlFor="password" className="label">
                  Kata sandi baru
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
              </div>
              <div>
                <label htmlFor="password_confirmation" className="label">
                  Ulangi kata sandi baru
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
            <div className="flex justify-end border-t border-slate-100 px-5 py-4">
              <button type="submit" className="btn-primary">
                Perbarui Kata Sandi
              </button>
            </div>
          </form>
        </div>
      </div>
    </PageShell>
  );
}
