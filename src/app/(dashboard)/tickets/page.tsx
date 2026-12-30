import { Suspense } from "react";
import Link from "next/link";
import { CheckCircle2, Plus } from "lucide-react";
import { TicketFilters } from "@/components/tickets/ticket-filters";
import { TicketList } from "@/components/tickets/ticket-list";
import { requireAuth } from "@/lib/auth";
import { PRIORITY_OPTIONS, STATUS_OPTIONS } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";
import type {
  Profile,
  TicketPriority,
  TicketStatus,
  TicketWithMeta,
} from "@/lib/types";

export const dynamic = "force-dynamic";

function sanitizeSearchTerm(raw: string): string {
  return raw.replaceAll(/[,()%*\\]/g, " ").trim().slice(0, 80);
}

export default async function TicketsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await requireAuth();
  const isAdmin = session.profile?.role === "admin";
  const params = await searchParams;

  const statusParam =
    typeof params.status === "string" &&
    STATUS_OPTIONS.includes(params.status as TicketStatus)
      ? (params.status as TicketStatus)
      : undefined;

  const priorityParam =
    typeof params.priority === "string" &&
    PRIORITY_OPTIONS.includes(params.priority as TicketPriority)
      ? (params.priority as TicketPriority)
      : undefined;

  const overdueOnly = params.overdue === "true";
  const createdBanner = params.created === "1";
  const deletedBanner = params.deleted === "1";
  const searchTerm =
    typeof params.q === "string" ? sanitizeSearchTerm(params.q) : "";

  const supabase = await createClient();

  let query = supabase
    .from("tickets_view")
    .select("*")
    .order("is_overdue", { ascending: false })
    .order("due_at", { ascending: true });

  if (statusParam) {
    query = query.eq("status", statusParam);
  }
  if (priorityParam) {
    query = query.eq("priority", priorityParam);
  }
  if (overdueOnly) {
    query = query.eq("is_overdue", true);
  }
  if (searchTerm) {
    query = query.or(
      `title.ilike.%${searchTerm}%,customer_name.ilike.%${searchTerm}%,location.ilike.%${searchTerm}%`,
    );
  }

  const [{ data: tickets, error }, { data: profiles }] = await Promise.all([
    query,
    supabase.from("profiles").select("id, full_name, email"),
  ]);

  const assigneeNames: Record<string, string> = {};
  for (const profile of (profiles as Pick<
    Profile,
    "id" | "full_name" | "email"
  >[]) ?? []) {
    assigneeNames[profile.id] = profile.full_name || profile.email;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Tickets
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {isAdmin
              ? "Manage all service tickets, deadlines, and technician assignments."
              : "Tickets currently assigned to you, ordered by urgency & deadline."}
          </p>
        </div>

        {isAdmin && (
          <Link
            href="/tickets/new"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800"
          >
            <Plus className="h-4 w-4" />
            New Ticket
          </Link>
        )}
      </div>

      {createdBanner && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          Ticket created with its priority SLA deadline.
        </div>
      )}

      {deletedBanner && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-slate-500" />
          Ticket deleted.
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          Failed to load tickets: {error.message}
        </div>
      )}

      <Suspense fallback={null}>
        <TicketFilters />
      </Suspense>

      <TicketList
        tickets={(tickets as TicketWithMeta[]) ?? []}
        assigneeNames={assigneeNames}
        emptyMessage={
          isAdmin
            ? "No tickets found. Click 'New Ticket' to create your first job."
            : "No tickets are assigned to you yet."
        }
      />
    </div>
  );
}
