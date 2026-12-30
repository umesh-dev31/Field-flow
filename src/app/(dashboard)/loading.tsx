export default function DashboardLoading() {
  return (
    <div className="animate-pulse space-y-6">
      <div className="space-y-2">
        <div className="h-7 w-40 rounded-lg bg-slate-200" />
        <div className="h-4 w-72 max-w-full rounded-lg bg-slate-200/70" />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-28 rounded-2xl border border-slate-200 bg-white p-4"
          >
            <div className="h-3.5 w-20 rounded bg-slate-200" />
            <div className="mt-4 h-7 w-12 rounded bg-slate-200" />
            <div className="mt-2 h-3 w-24 rounded bg-slate-100" />
          </div>
        ))}
      </div>

      <div className="h-64 rounded-2xl border border-slate-200 bg-white" />
    </div>
  );
}
