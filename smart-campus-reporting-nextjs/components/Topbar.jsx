'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import Icon from './Icon';
import { timeAgo } from '@/lib/format';

export default function Topbar({ title, subtitle, actions }) {
  const [unread, setUnread] = useState(0);
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const response = await fetch('/api/notifications/poll', { cache: 'no-store' });
        if (!response.ok) return;
        const data = await response.json();
        if (!cancelled) {
          setUnread(data.unread || 0);
          setItems(data.items || []);
        }
      } catch {
        // ignore polling errors
      }
    };

    load();
    const timer = setInterval(load, 30000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    const onClick = (event) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="flex items-center gap-3 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event('scr:sidebar-open'))}
          className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
          aria-label="Buka menu"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-bold text-slate-900">{title}</h1>
          {subtitle && <p className="truncate text-xs text-slate-500">{subtitle}</p>}
        </div>

        <div ref={wrapRef} className="relative">
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            className="relative rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
            aria-label="Notifikasi"
          >
            <Icon name="bell" />
            {unread > 0 && (
              <span className="absolute -right-1 -top-1 min-w-[18px] rounded-full bg-rose-500 px-1 text-center text-[10px] font-bold leading-[18px] text-white">
                {unread}
              </span>
            )}
          </button>

          {open && (
            <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                <p className="text-sm font-semibold text-slate-900">Notifikasi</p>
                <Link href="/notifications" className="text-xs font-semibold text-[#153363] hover:underline">
                  Lihat semua
                </Link>
              </div>
              {items.length === 0 ? (
                <p className="px-4 py-6 text-center text-sm text-slate-500">
                  Belum ada notifikasi.
                </p>
              ) : (
                <ul className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
                  {items.map((item) => (
                    <li key={item.id} className={item.read_at ? '' : 'bg-indigo-50/40'}>
                      <Link
                        href="/notifications"
                        onClick={() => setOpen(false)}
                        className="block px-4 py-3 hover:bg-slate-50"
                      >
                        <p className="text-sm font-semibold text-slate-800">{item.title}</p>
                        <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">{item.body}</p>
                        <p className="mt-1 text-[10px] uppercase tracking-wide text-slate-400">
                          {timeAgo(item.created_at)}
                        </p>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {actions}
      </div>
    </header>
  );
}
