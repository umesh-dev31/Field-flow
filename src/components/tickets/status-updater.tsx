"use client";

import { useState, useTransition } from "react";
import { AlertCircle, CheckCircle2, Circle, Loader2, PlayCircle } from "lucide-react";
import { updateTicketStatusAction } from "@/actions/tickets";
import { STATUS_LABELS, STATUS_OPTIONS } from "@/lib/constants";
import type { TicketStatus } from "@/lib/types";

interface StatusUpdaterProps {
  ticketId: string;
  currentStatus: TicketStatus;
}

const STATUS_ICONS: Record<TicketStatus, typeof Circle> = {
  open: Circle,
  in_progress: PlayCircle,
  resolved: CheckCircle2,
};

const ACTIVE_STYLES: Record<TicketStatus, string> = {
  open: "border-sky-500 bg-sky-50 text-sky-900 ring-1 ring-sky-500",
  in_progress:
    "border-amber-500 bg-amber-50 text-amber-900 ring-1 ring-amber-500",
  resolved:
    "border-emerald-500 bg-emerald-50 text-emerald-900 ring-1 ring-emerald-500",
};

export function StatusUpdater({ ticketId, currentStatus }: StatusUpdaterProps) {
  const [status, setStatus] = useState<TicketStatus>(currentStatus);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSelect(nextStatus: TicketStatus) {
    if (nextStatus === status || pending) return;
    setError(null);
    setSuccess(null);

    startTransition(async () => {
      const result = await updateTicketStatusAction(ticketId, nextStatus);
      if (result.error) {
        setError(result.error);
      } else {
        setStatus(nextStatus);
        setSuccess(`Status changed to ${STATUS_LABELS[nextStatus]}.`);
      }
    });
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-3">
        {STATUS_OPTIONS.map((option) => {
          const Icon = STATUS_ICONS[option];
          const active = status === option;

          return (
            <button
              key={option}
              type="button"
              disabled={pending}
              onClick={() => handleSelect(option)}
              className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-medium transition disabled:opacity-60 ${
                active
                  ? ACTIVE_STYLES[option]
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {pending && active ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Icon className="h-4 w-4" />
              )}
              {STATUS_LABELS[option]}
            </button>
          );
        })}
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {success && !error && (
        <p role="status" className="text-xs font-medium text-emerald-700">
          {success}
        </p>
      )}
    </div>
  );
}
