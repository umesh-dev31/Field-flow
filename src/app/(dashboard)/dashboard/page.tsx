import Link from "next/link";
import { AlertTriangle, ArrowRight, ChevronRight, Clock, Plus } from "lucide-react";
import { StatCards } from "@/components/dashboard/stat-cards";
import { WorkloadTable } from "@/components/dashboard/workload-table";
import {
  OverdueBadge,
  PriorityBadge,
  StatusBadge,
} from "@/components/tickets/badges";
import { requireAuth } from "@/lib/auth";
import { formatDateTime, getDeadlineSummary } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type {
  DashboardSummary,
  TechnicianWorkload,
  TicketWithMeta,
} from "@/lib/types";

export const dynamic = "force-dynamic";

const EMPTY_SUMMARY: DashboardSummary = {
  total_tickets: 0,
  open_tickets: 0,
  in_progress_tickets: 0,
  resolved_tickets: 0,
  overdue_tickets: 0,
  avg_resolution_hours: null,
};

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await requireAuth();
  const params = await searchParams;
  const isAdmin = session.profile?.role === "admin";
  const displayName =
    session.profile?.full_name || session.email.split("@")[0] || "there";
  const adminOnlyDenied = params.error === "admin_only";

  const supabase = await createClient();

  const [
    { data: summaryRows },
    { data: urgentTickets },
    workloadResult,
  ] = await Promise.all([
    supabase.rpc("get_dashboard_summary"),
    supabase
      .from("tickets_view")
      .select("*")
      .neq("status", "resolved")
      .order("is_overdue", { ascending: false })
      .order("due_at", { ascending: true })
      .limit(5),
    isAdmin
      ? supabase.rpc("get_technician_workload")
      : Promise.resolve({ data: [] as TechnicianWorkload[] }),
  ]);

  const summary =
    ((summaryRows as DashboardSummary[] | null)?.[0] as DashboardSummary) ??
    EMPTY_SUMMARY;
  const attentionList = (urgentTickets as TicketWithMeta[]) ?? [];
  const workloadRows = (workloadResult.data as TechnicianWorkload[]) ?? [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {isAdmin
              ? `Welcome back, ${displayName}. Live overview of operations & technician workload.`
              : `Welcome back, ${displayName}. Summary of your assigned field service jobs.`}
          </p>
        </div>

        {isAdmin ? (
          <Link
            href="/tickets/new"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800"
          >
            <Plus className="h-4 w-4" />
            New Ticket
          </Link>
        ) : (
          <Link
            href="/tickets"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800"
          >
            View My Tickets
            <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </div>

      {adminOnlyDenied && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <span>That section is restricted to Admins only.</span>
        </div>
      )}

      {/* KPI Cards */}
      <StatCards summary={summary} />

      {/* Attention Queue */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              {isAdmin ? "Upcoming & Overdue Tickets" : "Your Next Deadlines"}
            </h2>
            <p className="text-xs text-slate-500">
              Active tickets sorted by overdue status and nearest deadline.
            </p>
          </div>
          <Link
            href="/tickets"
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            See all
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {attentionList.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-8 text-center text-sm text-slate-500">
            No active tickets pending right now.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            {attentionList.map((ticket) => {
              const deadline = getDeadlineSummary(ticket.due_at, ticket.status);
              const isOverdue = ticket.is_overdue || deadline.isOverdue;

              return (
                <Link
                  key={ticket.id}
                  href={`/tickets/${ticket.id}`}
                  className={`flex items-center justify-between gap-3 px-4 py-3.5 transition ${
                    isOverdue
                      ? "bg-rose-50/40 hover:bg-rose-50/70"
                      : "hover:bg-slate-50"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-semibold text-slate-500">
                        #{ticket.ticket_number}
                      </span>
                      <StatusBadge status={ticket.status} />
                      <PriorityBadge priority={ticket.priority} />
                      {isOverdue && <OverdueBadge />}
                    </div>
                    <p className="mt-1 truncate text-sm font-medium text-slate-900">
                      {ticket.title}
                    </p>
                    <p
                      className={`mt-0.5 flex items-center gap-1 text-xs ${
                        isOverdue ? "font-medium text-rose-700" : "text-slate-500"
                      }`}
                    >
                      <Clock className="h-3.5 w-3.5 shrink-0" />
                      {deadline.label} · {formatDateTime(ticket.due_at)}
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Technician Workload (Admin Only) */}
      {isAdmin && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Technician Workload
              </h2>
              <p className="text-xs text-slate-500">
                Current ticket distribution across active field technicians.
              </p>
            </div>
            <Link
              href="/technicians"
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              Details
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <WorkloadTable rows={workloadRows} />
        </section>
      )}
    </div>
  );
}
