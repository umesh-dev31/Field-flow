import { Clock } from "lucide-react";
import { WorkloadTable } from "@/components/dashboard/workload-table";
import { PriorityBadge } from "@/components/tickets/badges";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { SlaPolicy, TechnicianWorkload } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function TechniciansPage() {
  await requireAdmin();
  const supabase = await createClient();

  const [{ data: workload }, { data: slaPolicies }] = await Promise.all([
    supabase.rpc("get_technician_workload"),
    supabase
      .from("sla_policies")
      .select("*")
      .order("sla_hours", { ascending: true }),
  ]);

  const rows = (workload as TechnicianWorkload[]) ?? [];
  const policies = (slaPolicies as SlaPolicy[]) ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Technicians & Workload
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Monitor active assignments, overdue tickets, and SLA policy targets.
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-slate-900">
          Active Field Technicians ({rows.length})
        </h2>
        <WorkloadTable rows={rows} />
      </section>

      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Clock className="h-4.5 w-4.5 text-slate-500" />
          <h2 className="text-base font-semibold text-slate-900">
            SLA Response Deadlines
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {policies.map((policy) => (
            <div
              key={policy.priority}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <PriorityBadge priority={policy.priority} />
              <p className="mt-3 text-xl font-semibold text-slate-900">
                {policy.sla_hours}h
              </p>
              <p className="mt-0.5 text-xs text-slate-500">Auto-deadline</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
