"use client";

import { useActionState, useState, useTransition } from "react";
import { AlertCircle, CheckCircle2, Loader2, Trash2 } from "lucide-react";
import {
  deleteTicketAction,
  updateTicketAdminAction,
  type TicketActionState,
} from "@/actions/tickets";
import {
  PRIORITY_LABELS,
  PRIORITY_OPTIONS,
  PRIORITY_SLA_HOURS,
} from "@/lib/constants";
import type { Profile, SlaPolicy, TicketPriority } from "@/lib/types";

interface AdminTicketControlsProps {
  ticketId: string;
  currentPriority: TicketPriority;
  currentAssignedTo: string | null;
  technicians: Pick<Profile, "id" | "full_name" | "email">[];
  slaPolicies: Pick<SlaPolicy, "priority" | "sla_hours" | "label">[];
}

const INITIAL_STATE: TicketActionState = {};

export function AdminTicketControls({
  ticketId,
  currentPriority,
  currentAssignedTo,
  technicians,
  slaPolicies,
}: AdminTicketControlsProps) {
  const [state, formAction, pending] = useActionState(
    updateTicketAdminAction,
    INITIAL_STATE,
  );
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, startDeleteTransition] = useTransition();

  const slaHoursByPriority = new Map<TicketPriority, number>(
    PRIORITY_OPTIONS.map((p) => [p, PRIORITY_SLA_HOURS[p]]),
  );
  for (const policy of slaPolicies) {
    slaHoursByPriority.set(policy.priority, policy.sla_hours);
  }

  function handleDelete() {
    setDeleteError(null);
    startDeleteTransition(async () => {
      const result = await deleteTicketAction(ticketId);
      if (result?.error) {
        setDeleteError(result.error);
      }
    });
  }

  return (
    <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div>
        <h2 className="text-sm font-semibold text-slate-900">Admin Controls</h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Changing priority recalculates SLA deadline for open tickets.
        </p>
      </div>

      <form action={formAction} className="space-y-3">
        <input type="hidden" name="ticketId" value={ticketId} />

        <div>
          <label
            htmlFor="admin-priority"
            className="block text-xs font-medium text-slate-700"
          >
            Priority
          </label>
          <select
            id="admin-priority"
            name="priority"
            defaultValue={currentPriority}
            className="mt-1 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
          >
            {PRIORITY_OPTIONS.map((p) => (
              <option key={p} value={p}>
                {PRIORITY_LABELS[p]} ({slaHoursByPriority.get(p)}h SLA)
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="admin-assignedTo"
            className="block text-xs font-medium text-slate-700"
          >
            Assigned technician
          </label>
          <select
            id="admin-assignedTo"
            name="assignedTo"
            defaultValue={currentAssignedTo ?? ""}
            className="mt-1 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
          >
            <option value="">Unassigned</option>
            {technicians.map((tech) => (
              <option key={tech.id} value={tech.id}>
                {tech.full_name || tech.email}
              </option>
            ))}
          </select>
        </div>

        {state.error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
            <span>{state.error}</span>
          </div>
        )}

        {state.success && !state.error && (
          <div
            role="status"
            className="flex items-center gap-1.5 text-xs font-medium text-emerald-700"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            {state.success}
          </div>
        )}

        <button
          type="submit"
          disabled={pending}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800 disabled:opacity-60"
        >
          {pending && <Loader2 className="h-4 w-4 animate-spin" />}
          Save Changes
        </button>
      </form>

      <div className="border-t border-slate-100 pt-4">
        {deleteError && (
          <p className="mb-2 text-xs text-rose-700">{deleteError}</p>
        )}

        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs font-medium text-rose-700 transition hover:bg-rose-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete Ticket
          </button>
        ) : (
          <div className="space-y-2 rounded-xl border border-rose-200 bg-rose-50 p-3">
            <p className="text-xs font-medium text-rose-900">
              Permanently delete this ticket and its notes?
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmDelete(false)}
                className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDelete}
                className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {deleting && <Loader2 className="h-3 w-3 animate-spin" />}
                Confirm
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
