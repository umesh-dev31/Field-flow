import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createTicketAction } from "@/actions/tickets";
import { TicketForm } from "@/components/tickets/ticket-form";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Profile, SlaPolicy } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function NewTicketPage() {
  await requireAdmin();
  const supabase = await createClient();

  const [{ data: technicians }, { data: slaPolicies }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, email")
      .eq("role", "technician")
      .eq("is_active", true)
      .order("full_name", { ascending: true }),
    supabase
      .from("sla_policies")
      .select("priority, sla_hours, label")
      .order("sla_hours", { ascending: true }),
  ]);

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <Link
          href="/tickets"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to tickets
        </Link>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-slate-900">
          Create Service Ticket
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          SLA deadline is calculated automatically from priority unless you set
          a custom deadline.
        </p>
      </div>

      <TicketForm
        action={createTicketAction}
        technicians={
          (technicians as Pick<Profile, "id" | "full_name" | "email">[]) ?? []
        }
        slaPolicies={
          (slaPolicies as Pick<SlaPolicy, "priority" | "sla_hours" | "label">[]) ??
          []
        }
      />
    </div>
  );
}
