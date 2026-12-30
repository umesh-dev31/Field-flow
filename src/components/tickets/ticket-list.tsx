import Link from "next/link";
import { ChevronRight, Clock, MapPin, Ticket, User2 } from "lucide-react";
import { formatDateTime, getDeadlineSummary } from "@/lib/format";
import type { TicketWithMeta } from "@/lib/types";
import {
  OverdueBadge,
  PriorityBadge,
  StatusBadge,
} from "@/components/tickets/badges";

interface TicketListProps {
  tickets: TicketWithMeta[];
  assigneeNames: Record<string, string>;
  emptyMessage?: string;
}

export function TicketList({
  tickets,
  assigneeNames,
  emptyMessage = "No tickets match the current filters.",
}: TicketListProps) {
  if (tickets.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
        <Ticket className="mx-auto h-8 w-8 text-slate-400" />
        <p className="mt-3 text-sm font-medium text-slate-700">
          {emptyMessage}
        </p>
      </div>
    );
  }

  return (
    <>
      {/* Mobile Cards */}
      <div className="space-y-3 md:hidden">
        {tickets.map((ticket) => {
          const deadline = getDeadlineSummary(ticket.due_at, ticket.status);
          const isOverdue = ticket.is_overdue || deadline.isOverdue;
          const assignee = ticket.assigned_to
            ? assigneeNames[ticket.assigned_to] ?? "Assigned"
            : "Unassigned";

          return (
            <Link
              key={ticket.id}
              href={`/tickets/${ticket.id}`}
              className={`block rounded-2xl border bg-white p-4 shadow-sm transition active:scale-[0.99] ${
                isOverdue
                  ? "border-rose-200 bg-rose-50/30 hover:border-rose-300"
                  : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-semibold text-slate-500">
                    #{ticket.ticket_number}
                  </span>
                  <StatusBadge status={ticket.status} />
                  <PriorityBadge priority={ticket.priority} />
                  {isOverdue && <OverdueBadge />}
                </div>
                <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              </div>

              <h3 className="mt-2 text-sm font-semibold text-slate-900">
                {ticket.title}
              </h3>

              <div className="mt-2.5 space-y-1.5 text-xs text-slate-600">
                <p className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span className="truncate">
                    {ticket.customer_name} · {ticket.location}
                  </span>
                </p>
                <p className="flex items-center gap-1.5">
                  <User2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span>{assignee}</span>
                </p>
                <p
                  className={`flex items-center gap-1.5 ${
                    isOverdue ? "font-medium text-rose-700" : "text-slate-600"
                  }`}
                >
                  <Clock className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {deadline.label} · {formatDateTime(ticket.due_at)}
                  </span>
                </p>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Desktop Table */}
      <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:block">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-medium tracking-wide text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Ticket</th>
                <th className="px-4 py-3">Customer / Location</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Assignee</th>
                <th className="px-4 py-3">Deadline</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tickets.map((ticket) => {
                const deadline = getDeadlineSummary(ticket.due_at, ticket.status);
                const isOverdue = ticket.is_overdue || deadline.isOverdue;
                const assignee = ticket.assigned_to
                  ? assigneeNames[ticket.assigned_to] ?? "Assigned"
                  : "Unassigned";

                return (
                  <tr
                    key={ticket.id}
                    className={
                      isOverdue
                        ? "bg-rose-50/40 hover:bg-rose-50/70"
                        : "hover:bg-slate-50/70"
                    }
                  >
                    <td className="px-4 py-3.5">
                      <Link
                        href={`/tickets/${ticket.id}`}
                        className="font-medium text-slate-900 underline-offset-4 hover:underline"
                      >
                        {ticket.title}
                      </Link>
                      <div className="mt-0.5 text-xs text-slate-500">
                        #{ticket.ticket_number}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-slate-800">
                        {ticket.customer_name}
                      </div>
                      <div className="mt-0.5 max-w-[220px] truncate text-xs text-slate-500">
                        {ticket.location}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StatusBadge status={ticket.status} />
                        {isOverdue && <OverdueBadge />}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <PriorityBadge priority={ticket.priority} />
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">{assignee}</td>
                    <td className="px-4 py-3.5">
                      <div
                        className={`text-xs font-medium ${
                          isOverdue ? "text-rose-700" : "text-slate-800"
                        }`}
                      >
                        {deadline.label}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {formatDateTime(ticket.due_at)}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Link
                        href={`/tickets/${ticket.id}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Open
                        <ChevronRight className="h-3.5 w-3.5" />
                      </Link>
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
