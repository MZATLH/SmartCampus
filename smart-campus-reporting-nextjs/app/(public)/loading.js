export default function PublicLoading() {
  return (
    <div className="animate-pulse space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <div className="h-7 w-48 rounded-lg bg-slate-200" />
          <div className="mt-2 h-4 w-72 rounded bg-slate-100" />
        </div>
        <div className="h-9 w-32 rounded-xl bg-slate-200" />
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex gap-2">
          <div className="h-9 w-20 rounded-lg bg-slate-200" />
          <div className="h-9 w-20 rounded-lg bg-slate-100" />
          <div className="h-9 w-20 rounded-lg bg-slate-100" />
        </div>
        <div className="mt-4 h-10 w-full rounded-xl bg-slate-100" />
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-20 w-full rounded-xl bg-slate-100" />
        ))}
      </div>
    </div>
  );
}
