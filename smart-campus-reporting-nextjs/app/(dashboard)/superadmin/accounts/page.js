import Link from 'next/link';
import PageShell from '@/components/PageShell';
import Icon from '@/components/Icon';
import Pagination from '@/components/Pagination';
import ConfirmSubmitButton from '@/components/ConfirmSubmitButton';
import { requireUser } from '@/lib/auth';
import { getUsersPage } from '@/lib/data';
import { ROLE_LABELS } from '@/lib/constants';
import { formatDate, initials } from '@/lib/format';
import { toggleAccountAction } from '@/app/actions/admin';

export const metadata = { title: 'Kelola Akun' };

export default async function AccountsPage({ searchParams }) {
  const actor = await requireUser('superadmin');
  const params = (await searchParams) || {};
  const page = Math.max(1, Number(params.page || 1));
  const result = await getUsersPage({ page, perPage: 12 });

  return (
    <PageShell
      title="Kelola Akun"
      subtitle="Akun Pelapor, Sarpras, dan Superadmin"
      success={params.success}
      error={params.error}
      actions={
        <Link href="/superadmin/accounts/create" className="btn-primary btn-sm">
          <Icon name="plus" className="h-4 w-4" /> Tambah Akun
        </Link>
      }
    >
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="font-semibold text-slate-900">Daftar akun</h2>
            <p className="text-xs text-slate-500">
              Login menggunakan username. Nonaktifkan akun alih-alih menghapus agar riwayat tetap
              utuh.
            </p>
          </div>
          <span className="badge bg-slate-100 text-slate-700 ring-slate-200">
            {result.total} akun
          </span>
        </div>

        <div className="table-wrap">
          <table className="table-base">
            <thead>
              <tr>
                <th>Nama</th>
                <th>Username</th>
                <th>Email</th>
                <th>Peran</th>
                <th>Status</th>
                <th>Dibuat</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {result.items.map((account) => (
                <tr key={account.id} className="hover:bg-slate-50">
                  <td>
                    <div className="flex items-center gap-3">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-slate-100 text-[10px] font-bold text-slate-600">
                        {initials(account.name)}
                      </span>
                      <div>
                        <p className="font-semibold text-slate-800">{account.name}</p>
                        {account.id === actor.id && (
                          <p className="text-[11px] font-medium text-indigo-500">Akun Anda</p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="font-mono text-xs text-slate-600">{account.username}</td>
                  <td className="text-sm text-slate-600">{account.email}</td>
                  <td>
                    <span className="badge bg-indigo-50 text-indigo-700 ring-indigo-200">
                      {ROLE_LABELS[account.role_name] || account.role_name}
                    </span>
                  </td>
                  <td>
                    {account.is_active ? (
                      <span className="badge bg-emerald-100 text-emerald-700 ring-emerald-200">
                        Aktif
                      </span>
                    ) : (
                      <span className="badge bg-slate-100 text-slate-600 ring-slate-200">
                        Nonaktif
                      </span>
                    )}
                  </td>
                  <td className="whitespace-nowrap text-xs text-slate-500">
                    {formatDate(account.created_at)}
                  </td>
                  <td>
                    <div className="flex items-center justify-end gap-1">
                      <Link
                        href={`/superadmin/accounts/${account.id}/edit`}
                        className="btn-ghost btn-sm"
                      >
                        Edit
                      </Link>
                      {account.id !== actor.id && (
                        <form action={toggleAccountAction}>
                          <input type="hidden" name="account_id" value={account.id} />
                          <ConfirmSubmitButton
                            message="Ubah status aktif akun ini?"
                            className={`btn-ghost btn-sm ${
                              account.is_active ? '!text-rose-600' : '!text-emerald-600'
                            }`}
                          >
                            {account.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                          </ConfirmSubmitButton>
                        </form>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="border-t border-slate-100 px-5 py-4">
          <Pagination
            page={result.page || page}
            total={result.total}
            perPage={12}
            basePath="/superadmin/accounts"
          />
        </div>
      </div>
    </PageShell>
  );
}
