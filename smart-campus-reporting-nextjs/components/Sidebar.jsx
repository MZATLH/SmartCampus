'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import Icon from './Icon';
import { ROLE_LABELS } from '@/lib/constants';
import { initials } from '@/lib/format';
import { logoutAction } from '@/app/actions/auth';

function itemClass(active) {
  return `nav-link ${active ? 'nav-link-active' : ''}`;
}

export default function Sidebar({ user, unread = 0 }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const openHandler = () => setOpen(true);
    const closeHandler = () => setOpen(false);
    window.addEventListener('scr:sidebar-open', openHandler);
    window.addEventListener('scr:sidebar-close', closeHandler);
    return () => {
      window.removeEventListener('scr:sidebar-open', openHandler);
      window.removeEventListener('scr:sidebar-close', closeHandler);
    };
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const role = user?.role_name;
  const is = (prefix, exact = false) =>
    exact ? pathname === prefix : pathname === prefix || pathname.startsWith(`${prefix}/`);

  return (
    <>
      <div
        onClick={() => setOpen(false)}
        className={`fixed inset-0 z-30 bg-slate-900/60 backdrop-blur-sm lg:hidden ${
          open ? 'block' : 'hidden'
        }`}
      />

      <aside
        id="app-sidebar"
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col bg-slate-900 text-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between gap-3 px-5 py-5">
          <Link href="/" className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-500 text-lg font-black shadow-lg shadow-indigo-900/40">
              SC
            </span>
            <span className="leading-tight">
              <span className="block text-sm font-bold tracking-wide">Smart Campus</span>
              <span className="block text-[11px] font-medium uppercase tracking-[0.18em] text-slate-400">
                Reporting
              </span>
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Tutup menu"
          >
            <Icon name="close" className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
          <p className="px-3 pb-2 pt-3 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
            Menu {ROLE_LABELS[role] || ''}
          </p>

          {role === 'pelapor' && (
            <>
              <Link href="/pelapor" className={itemClass(is('/pelapor', true))}>
                <Icon name="home" /> Dashboard
              </Link>
              <Link
                href="/pelapor/reports"
                className={itemClass(is('/pelapor/reports'))}
              >
                <Icon name="list" /> Laporan Saya
              </Link>
              <Link
                href="/pelapor/reports/create"
                className={itemClass(is('/pelapor/reports/create'))}
              >
                <Icon name="plus" /> Buat Laporan
              </Link>
            </>
          )}

          {role === 'sarpras' && (
            <>
              <Link href="/sarpras" className={itemClass(is('/sarpras', true))}>
                <Icon name="home" /> Dashboard
              </Link>
              <Link href="/sarpras/reports" className={itemClass(is('/sarpras/reports'))}>
                <Icon name="list" /> Semua Laporan
              </Link>
              <Link href="/sarpras/review" className={itemClass(is('/sarpras/review'))}>
                <Icon name="shield" /> Tinjauan Duplikat
              </Link>
            </>
          )}

          {role === 'superadmin' && (
            <>
              <Link href="/superadmin" className={itemClass(is('/superadmin', true))}>
                <Icon name="chart" /> Statistik
              </Link>
              <Link
                href="/superadmin/accounts"
                className={itemClass(is('/superadmin/accounts'))}
              >
                <Icon name="users" /> Kelola Akun
              </Link>
              <Link href="/superadmin/master" className={itemClass(is('/superadmin/master'))}>
                <Icon name="database" /> Master Data
              </Link>
              <Link
                href="/superadmin/duplicate-checks"
                className={itemClass(is('/superadmin/duplicate-checks'))}
              >
                <Icon name="sparkles" /> Audit Cek AI
              </Link>
            </>
          )}

          <Link href="/laporan" className={itemClass(is('/laporan'))}>
            <Icon name="list" /> Laporan Publik
          </Link>

          <Link href="/notifications" className={itemClass(is('/notifications'))}>
            <Icon name="bell" /> Notifikasi
            {unread > 0 && (
              <span className="ml-auto rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-bold">
                {unread}
              </span>
            )}
          </Link>
        </nav>

        <div className="border-t border-white/10 p-3">
          <div className="flex items-center gap-3 rounded-xl bg-white/5 px-3 py-2.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-indigo-500 text-xs font-bold">
              {initials(user?.name)}
            </span>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-sm font-semibold">{user?.name}</span>
              <span className="block truncate text-[11px] text-slate-400">
                @{user?.username}
              </span>
            </span>
            <form action={logoutAction}>
              <button
                type="submit"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
                title="Keluar"
              >
                <Icon name="logout" />
              </button>
            </form>
          </div>
        </div>
      </aside>
    </>
  );
}
