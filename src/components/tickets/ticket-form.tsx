"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { AlertCircle, Clock, Loader2 } from "lucide-react";
import type { TicketActionState } from "@/actions/tickets";
import {
  PRIORITY_LABELS,
  PRIORITY_OPTIONS,
  PRIORITY_SLA_HOURS,
} from "@/lib/constants";
import type { Profile, SlaPolicy, TicketPriority } from "@/lib/types";

interface TicketFormProps {
  action: (
    prevState: TicketActionState,
    formData: FormData,
  ) => Promise<TicketActionState>;
  technicians: Pick<Profile, "id" | "full_name" | "email">[];
  slaPolicies: Pick<SlaPolicy, "priority" | "sla_hours" | "label">[];
}

const INITIAL_STATE: TicketActionState = {};

export function TicketForm({
  action,
  technicians,
  slaPolicies,
}: TicketFormProps) {
  const [state, formAction, pending] = useActionState(action, INITIAL_STATE);
  const [priority, setPriority] = useState<TicketPriority>("medium");
  const [customDueLocal, setCustomDueLocal] = useState("");

  const slaHoursByPriority = new Map<TicketPriority, number>(
    PRIORITY_OPTIONS.map((p) => [p, PRIORITY_SLA_HOURS[p]]),
  );
  for (const policy of slaPolicies) {
    slaHoursByPriority.set(policy.priority, policy.sla_hours);
  }

  const selectedSlaHours = slaHoursByPriority.get(priority) ?? 24;
  const parsedCustomDue = customDueLocal ? new Date(customDueLocal) : null;
  const customDueIso =
    parsedCustomDue && !Number.isNaN(parsedCustomDue.getTime())
      ? parsedCustomDue.toISOString()
      : "";

  return (
    <form
      action={formAction}
      className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
    >
      {state.error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{state.error}</span>
        </div>
      )}

      <div className="space-y-4">
        <div>
          <label
            htmlFor="title"
            className="block text-sm font-medium text-slate-700"
          >
            Ticket title <span className="text-rose-500">*</span>
          </label>
          <input
            id="title"
            name="title"
            type="text"
            required
            minLength={3}
            maxLength={120}
            placeholder="e.g., AC unit cooling failure on 2nd floor"
            className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="description"
            className="block text-sm font-medium text-slate-700"
          >
            Problem description
          </label>
          <textarea
            id="description"
            name="description"
            rows={3}
            maxLength={2000}
            placeholder="Include symptoms, equipment model, or access instructions..."
            className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="customerName"
              className="block text-sm font-medium text-slate-700"
            >
              Customer name <span className="text-rose-500">*</span>
            </label>
            <input
              id="customerName"
              name="customerName"
              type="text"
              required
              minLength={2}
              maxLength={100}
              placeholder="Acme Corp / Priya Nair"
              className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="customerPhone"
              className="block text-sm font-medium text-slate-700"
            >
              Customer phone
            </label>
            <input
              id="customerPhone"
              name="customerPhone"
              type="tel"
              maxLength={30}
              placeholder="+91 98765 43210"
              className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="location"
            className="block text-sm font-medium text-slate-700"
          >
            Service location <span className="text-rose-500">*</span>
          </label>
          <input
            id="location"
            name="location"
            type="text"
            required
            minLength={3}
            maxLength={240}
            placeholder="Full street address, building & floor"
            className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="priority"
              className="block text-sm font-medium text-slate-700"
            >
              Priority <span className="text-rose-500">*</span>
            </label>
            <select
              id="priority"
              name="priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as TicketPriority)}
              className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none"
            >
              {PRIORITY_OPTIONS.map((p) => (
                <option key={p} value={p}>
                  {PRIORITY_LABELS[p]} ({slaHoursByPriority.get(p)}h SLA)
                </option>
              ))}
            </select>
            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500">
              <Clock className="h-3.5 w-3.5 text-slate-400" />
              Auto-deadline: {selectedSlaHours} hours from creation
            </p>
          </div>

          <div>
            <label
              htmlFor="assignedTo"
              className="block text-sm font-medium text-slate-700"
            >
              Assign technician
            </label>
            <select
              id="assignedTo"
              name="assignedTo"
              defaultValue=""
              className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none"
            >
              <option value="">Unassigned</option>
              {technicians.map((tech) => (
                <option key={tech.id} value={tech.id}>
                  {tech.full_name || tech.email}
                </option>
              ))}
            </select>
            {technicians.length === 0 && (
              <p className="mt-1.5 text-xs text-amber-600">
                No active technicians yet. Sign up a technician account first.
              </p>
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor="customDueLocal"
            className="block text-sm font-medium text-slate-700"
          >
            Custom deadline <span className="text-slate-400">(optional)</span>
          </label>
          <input
            id="customDueLocal"
            type="datetime-local"
            value={customDueLocal}
            onChange={(e) => setCustomDueLocal(e.target.value)}
            className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none sm:max-w-xs"
          />
          <input type="hidden" name="dueAt" value={customDueIso} />
          <p className="mt-1 text-xs text-slate-500">
            Leave empty to let Supabase automatically set the SLA deadline based
            on priority.
          </p>
        </div>
      </div>

      <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
        <Link
          href="/tickets"
          className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending && <Loader2 className="h-4 w-4 animate-spin" />}
          Create Ticket
        </button>
      </div>
    </form>
  );
}
