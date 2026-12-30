"use client";

import { useActionState, useEffect, useRef } from "react";
import { AlertCircle, Loader2, MessageSquarePlus } from "lucide-react";
import {
  addTicketNoteAction,
  type TicketActionState,
} from "@/actions/tickets";
import { formatDateTime } from "@/lib/format";
import type { TicketNote } from "@/lib/types";

interface TicketNotesProps {
  ticketId: string;
  currentUserId: string;
  notes: TicketNote[];
  authorNames: Record<string, string>;
}

const INITIAL_STATE: TicketActionState = {};

export function TicketNotes({
  ticketId,
  currentUserId,
  notes,
  authorNames,
}: TicketNotesProps) {
  const [state, formAction, pending] = useActionState(
    addTicketNoteAction,
    INITIAL_STATE,
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.success && state.timestamp) {
      formRef.current?.reset();
    }
  }, [state.success, state.timestamp]);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-sm font-semibold text-slate-900">
        Field Notes & Work Log
      </h2>
      <p className="mt-0.5 text-xs text-slate-500">
        Record diagnosis updates, parts replaced, or completion remarks.
      </p>

      <form ref={formRef} action={formAction} className="mt-4 space-y-2.5">
        <input type="hidden" name="ticketId" value={ticketId} />
        <textarea
          name="body"
          rows={3}
          required
          maxLength={1500}
          placeholder="Add an update from the field..."
          className="block w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none"
        />

        {state.error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
            <span>{state.error}</span>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={pending}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white transition hover:bg-slate-800 disabled:opacity-60"
          >
            {pending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <MessageSquarePlus className="h-3.5 w-3.5" />
            )}
            Add Note
          </button>
        </div>
      </form>

      <div className="mt-5 space-y-3">
        {notes.length === 0 ? (
          <p className="rounded-xl bg-slate-50 px-4 py-6 text-center text-xs text-slate-500">
            No field notes yet.
          </p>
        ) : (
          notes.map((note) => {
            const isOwn = note.author_id === currentUserId;
            const authorLabel = isOwn
              ? `${authorNames[note.author_id] ?? "You"} (You)`
              : authorNames[note.author_id] ?? "Service Team";

            return (
              <div
                key={note.id}
                className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-slate-800">
                    {authorLabel}
                  </span>
                  <span className="text-slate-500">
                    {formatDateTime(note.created_at)}
                  </span>
                </div>
                <p className="mt-1.5 whitespace-pre-wrap text-sm text-slate-700">
                  {note.body}
                </p>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
