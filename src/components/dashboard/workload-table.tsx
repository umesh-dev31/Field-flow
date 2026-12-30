import { AlertTriangle, Users } from "lucide-react";
import type { TechnicianWorkload } from "@/lib/types";

interface WorkloadTableProps {
  rows: TechnicianWorkload[];
}

export function WorkloadTable({ rows }: WorkloadTableProps) {
  if (rows.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
        <Users className="mx-auto h-7 w-7 text-slate-400" />
        <p className="mt-2.5 text-sm font-medium text-slate-700">
          No active technicians yet
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Technicians will appear here once they sign up.
        </p>
      </div>
    );
  }

  const maxActive = Math.max(
    1,
    ...rows.map((r) => Number(r.active_count ?? 0)),
  );

  return (
    <>
      {/* Mobile Cards */}
      <div className="space-y-3 md:hidden">
        {rows.map((row) => {
          const open = Number(row.open_count ?? 0);
          const inProgress = Number(row.in_progress_count ?? 0);
          const resolved = Number(row.resolved_count ?? 0);
          const overdue = Number(row.overdue_count ?? 0);
          const active = Number(row.active_count ?? 0);
          const barPct = Math.round((active / maxActive) * 100);

          return (
            <div
              key={row.technician_id}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {row.technician_name || row.technician_email}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {row.technician_email}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                  {active} active
                </span>
              </div>

              <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full transition-all ${
                    overdue > 0 ? "bg-rose-500" : "bg-slate-900"
                  }`}
                  style={{ width: `${barPct}%` }}
                />
              </div>

              <div className="mt-3 grid grid-cols-4 gap-2 text-center text-xs">
                <div className="rounded-lg bg-sky-50 py-1.5">
                  <p className="font-semibold text-sky-800">{open}</p>
                  <p className="text-[10px] text-sky-600">Open</p>
                </div>
                <div className="rounded-lg bg-amber-50 py-1.5">
                  <p className="font-semibold text-amber-800">{inProgress}</p>
                  <p className="text-[10px] text-amber-600">Active</p>
                </div>
                <div className="rounded-lg bg-rose-50 py-1.5">
                  <p className="font-semibold text-rose-800">{overdue}</p>
                  <p className="text-[10px] text-rose-600">Overdue</p>
                </div>
                <div className="rounded-lg bg-emerald-50 py-1.5">
                  <p className="font-semibold text-emerald-800">{resolved}</p>
                  <p className="text-[10px] text-emerald-600">Done</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop Table */}
      <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:block">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-medium tracking-wide text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Technician</th>
                <th className="px-4 py-3 text-center">Open</th>
                <th className="px-4 py-3 text-center">In Progress</th>
                <th className="px-4 py-3 text-center">Overdue</th>
                <th className="px-4 py-3 text-center">Resolved</th>
                <th className="px-4 py-3">Active Load</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((row) => {
                const open = Number(row.open_count ?? 0);
                const inProgress = Number(row.in_progress_count ?? 0);
                const resolved = Number(row.resolved_count ?? 0);
                const overdue = Number(row.overdue_count ?? 0);
                const active = Number(row.active_count ?? 0);
                const barPct = Math.round((active / maxActive) * 100);

                return (
                  <tr key={row.technician_id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-slate-900">
                        {row.technician_name || row.technician_email}
                      </div>
                      <div className="text-xs text-slate-500">
                        {row.technician_email}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-center font-medium text-sky-700">
                      {open}
                    </td>
                    <td className="px-4 py-3.5 text-center font-medium text-amber-700">
                      {inProgress}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      {overdue > 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-200">
                          <AlertTriangle className="h-3 w-3" />
                          {overdue}
                        </span>
                      ) : (
                        <span className="text-slate-400">0</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-center font-medium text-emerald-700">
                      {resolved}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="h-2 w-28 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full ${
                              overdue > 0 ? "bg-rose-500" : "bg-slate-900"
                            }`}
                            style={{ width: `${barPct}%` }}
                          />
                        </div>
                        <span className="text-xs font-medium text-slate-700">
                          {active} active
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
