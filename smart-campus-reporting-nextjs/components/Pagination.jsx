import Link from 'next/link';

function buildHref(basePath, params, page) {
  const search = new URLSearchParams();
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    if (Array.isArray(value)) {
      value.forEach((item) => search.append(key, item));
    } else {
      search.set(key, value);
    }
  });
  if (page > 1) search.set('page', String(page));
  else search.delete('page');
  const query = search.toString();
  return query ? `${basePath}?${query}` : basePath;
}

export default function Pagination({ page = 1, total = 0, perPage = 10, basePath, params = {} }) {
  const lastPage = Math.max(1, Math.ceil(total / perPage));
  if (lastPage <= 1) return null;

  const current = Math.min(Math.max(1, page), lastPage);
  const pages = [];
  const start = Math.max(1, current - 2);
  const end = Math.min(lastPage, current + 2);
  for (let i = start; i <= end; i += 1) pages.push(i);

  return (
    <nav className="flex flex-wrap items-center justify-between gap-3" aria-label="Pagination">
      <p className="text-xs text-slate-500">
        Halaman {current} dari {lastPage}
      </p>
      <div className="flex items-center gap-1">
        {current > 1 ? (
          <Link
            href={buildHref(basePath, params, current - 1)}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            Sebelumnya
          </Link>
        ) : (
          <span className="rounded-lg border border-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-300">
            Sebelumnya
          </span>
        )}

        {start > 1 && (
          <>
            <Link
              href={buildHref(basePath, params, 1)}
              className="rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              1
            </Link>
            {start > 2 && <span className="px-1 text-xs text-slate-400">…</span>}
          </>
        )}

        {pages.map((pageNumber) =>
          pageNumber === current ? (
            <span
              key={pageNumber}
              className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
            >
              {pageNumber}
            </span>
          ) : (
            <Link
              key={pageNumber}
              href={buildHref(basePath, params, pageNumber)}
              className="rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              {pageNumber}
            </Link>
          ),
        )}

        {end < lastPage && (
          <>
            {end < lastPage - 1 && <span className="px-1 text-xs text-slate-400">…</span>}
            <Link
              href={buildHref(basePath, params, lastPage)}
              className="rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              {lastPage}
            </Link>
          </>
        )}

        {current < lastPage ? (
          <Link
            href={buildHref(basePath, params, current + 1)}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            Berikutnya
          </Link>
        ) : (
          <span className="rounded-lg border border-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-300">
            Berikutnya
          </span>
        )}
      </div>
    </nav>
  );
}
