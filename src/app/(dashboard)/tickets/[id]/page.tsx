import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  MapPin,
  Phone,
  User2,
} from "lucide-react";
import { z } from "zod";
import { AdminTicketControls } from "@/components/tickets/admin-ticket-controls";
import {
  OverdueBadge,
  PriorityBadge,
  StatusBadge,
} from "@/components/tickets/badges";
import { StatusUpdater } from "@/components/tickets/status-updater";
import { TicketNotes } from "@/components/tickets/ticket-notes";
import { requireAuth } from "@/lib/auth";
import { formatDateTime, getDeadlineSummary } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type {
  Profile,
  SlaPolicy,
  TicketNote,
  TicketWithMeta,
} from "@/lib/types";

export const dynamic = "force-dynamic";

const uuidSchema = z.string().uuid();

export default async function TicketDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) {
    notFound();
  }

  const session = await requireAuth();
  const isAdmin = session.profile?.role === "admin";
  const supabase = await createClient();

  const { data: ticket } = await supabase
    .from("tickets_view")
    .select("*")
    .eq("id", id)
    .maybeSingle<TicketWithMeta>();

  if (!ticket) {
    notFound();
  }

  const [
    { data: notes },
    { data: profiles },
    { data: slaPolicies },
  ] = await Promise.all([
    supabase
      .from("ticket_notes")
      .select("*")
      .eq("ticket_id", ticket.id)
      .order("created_at", { ascending: false }),
    supabase.from("profiles").select("id, full_name, email, role, is_active"),
    supabase
      .from("sla_policies")
      .select("priority, sla_hours, label")
      .order("sla_hours", { ascending: true }),
  ]);

  const profileRows =
    (profiles as Pick<
      Profile,
      "id" | "full_name" | "email" | "role" | "is_active"
    >[]) ?? [];

  const authorNames: Record<string, string> = {};
  for (const p of profileRows) {
    authorNames[p.id] = p.full_name || p.email;
  }

  const technicians = profileRows
    .filter((p) => p.role === "technician" && p.is_active)
    .map(({ id: techId, full_name, email }) => ({
      id: techId,
      full_name,
      email,
    }))
    .sort((a, b) =>
      (a.full_name || a.email).localeCompare(b.full_name || b.email),
    );

  const deadline = getDeadlineSummary(ticket.due_at, ticket.status);
  const isOverdue = ticket.is_overdue || deadline.isOverdue;
  const assigneeName = ticket.assigned_to
    ? authorNames[ticket.assigned_to] ?? "Assigned Technician"
    : "Unassigned";

  return (
    <div className="space-y-5">
      <div>
        <Link
          href="/tickets"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to tickets
        </Link>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-slate-500">
            #{ticket.ticket_number}
          </span>
          <StatusBadge status={ticket.status} />
          <PriorityBadge priority={ticket.priority} />
          {isOverdue && <OverdueBadge />}
        </div>

        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
          {ticket.title}
        </h1>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Main Column */}
        <div className="space-y-5 lg:col-span-2">
          {/* Status Workflow */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-semibold text-slate-900">
              Update Status
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Move this job through Open → In Progress → Resolved.
            </p>
            <div className="mt-3.5">
              <StatusUpdater
                ticketId={ticket.id}
                currentStatus={ticket.status}
              />
            </div>
          </section>

          {/* Description & Customer Info */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-semibold text-slate-900">
              Job Details
            </h2>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
              {ticket.description || "No additional description provided."}
            </p>

            <div className="mt-5 grid gap-3 border-t border-slate-100 pt-4 text-sm sm:grid-cols-2">
              <div className="flex items-start gap-2.5">
                <User2 className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <div>
                  <p className="text-xs text-slate-500">Customer</p>
                  <p className="font-medium text-slate-900">
                    {ticket.customer_name}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <div>
                  <p className="text-xs text-slate-500">Phone</p>
                  {ticket.customer_phone ? (
                    <a
                      href={`tel:${ticket.customer_phone}`}
                      className="font-medium text-slate-900 underline-offset-4 hover:underline"
                    >
                      {ticket.customer_phone}
                    </a>
                  ) : (
                    <p className="text-slate-500">—</p>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-2.5 sm:col-span-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <div>
                  <p className="text-xs text-slate-500">Service Location</p>
                  <p className="font-medium text-slate-900">
                    {ticket.location}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Field Notes */}
          <TicketNotes
            ticketId={ticket.id}
            currentUserId={session.userId}
            notes={(notes as TicketNote[]) ?? []}
            authorNames={authorNames}
          />
        </div>

        {/* Sidebar */}
        <div className="space-y-5">
          <section
            className={`rounded-2xl border p-5 shadow-sm ${
              isOverdue
                ? "border-rose-200 bg-rose-50/40"
                : "border-slate-200 bg-white"
            }`}
          >
            <h2 className="text-sm font-semibold text-slate-900">
              SLA & Schedule
            </h2>
            <dl className="mt-3.5 space-y-3 text-sm">
              <div className="flex items-start gap-2.5">
                <CalendarClock
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    isOverdue ? "text-rose-600" : "text-slate-400"
                  }`}
                />
                <div>
                  <dt className="text-xs text-slate-500">Deadline</dt>
                  <dd
                    className={`font-semibold ${
                      isOverdue ? "text-rose-700" : "text-slate-900"
                    }`}
                  >
                    {deadline.label}
                  </dd>
                  <dd className="text-xs text-slate-500">
                    {formatDateTime(ticket.due_at)}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <User2 className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <div>
                  <dt className="text-xs text-slate-500">Assigned To</dt>
                  <dd className="font-medium text-slate-900">{assigneeName}</dd>
                </div>
              </div>

              <div className="border-t border-slate-200/70 pt-3 text-xs text-slate-500">
                <div className="flex justify-between gap-2">
                  <span>Created</span>
                  <span className="font-medium text-slate-700">
                    {formatDateTime(ticket.created_at)}
                  </span>
                </div>
                {ticket.resolved_at && (
                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Resolved
                    </span>
                    <span className="font-medium text-emerald-700">
                      {formatDateTime(ticket.resolved_at)}
                    </span>
                  </div>
                )}
              </div>
            </dl>
          </section>

          {isAdmin && (
            <AdminTicketControls
              ticketId={ticket.id}
              currentPriority={ticket.priority}
              currentAssignedTo={ticket.assigned_to}
              technicians={technicians}
              slaPolicies={
                (slaPolicies as Pick<
                  SlaPolicy,
                  "priority" | "sla_hours" | "label"
                >[]) ?? []
              }
            />
          )}
        </div>
      </div>
    </div>
  );
}
