"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type { TicketStatus } from "@/lib/types";

export interface TicketActionState {
  error?: string;
  success?: string;
  timestamp?: number;
}

const uuidSchema = z.string().uuid("Invalid ID.");

const createTicketSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters.")
    .max(120, "Title must be under 120 characters."),
  description: z
    .string()
    .trim()
    .max(2000, "Description is too long.")
    .optional()
    .default(""),
  customerName: z
    .string()
    .trim()
    .min(2, "Customer name must be at least 2 characters.")
    .max(100, "Customer name is too long."),
  customerPhone: z
    .string()
    .trim()
    .max(30, "Phone number is too long.")
    .optional(),
  location: z
    .string()
    .trim()
    .min(3, "Location must be at least 3 characters.")
    .max(240, "Location is too long."),
  priority: z.enum(["low", "medium", "high", "urgent"]),
  assignedTo: z
    .string()
    .trim()
    .optional()
    .refine(
      (val) => !val || uuidSchema.safeParse(val).success,
      "Invalid technician selection.",
    ),
  dueAt: z
    .string()
    .trim()
    .optional()
    .refine((val) => {
      if (!val) return true;
      return !Number.isNaN(new Date(val).getTime());
    }, "Invalid deadline date/time."),
});

const statusSchema = z.enum(["open", "in_progress", "resolved"]);

const adminUpdateSchema = z.object({
  ticketId: uuidSchema,
  priority: z.enum(["low", "medium", "high", "urgent"]),
  assignedTo: z
    .string()
    .trim()
    .optional()
    .refine(
      (val) => !val || uuidSchema.safeParse(val).success,
      "Invalid technician selection.",
    ),
});

const addNoteSchema = z.object({
  ticketId: uuidSchema,
  body: z
    .string()
    .trim()
    .min(1, "Note cannot be empty.")
    .max(1500, "Note must be under 1500 characters."),
});

function revalidateTicketViews(ticketId: string) {
  revalidatePath("/tickets");
  revalidatePath(`/tickets/${ticketId}`);
  revalidatePath("/dashboard");
  revalidatePath("/technicians");
}

export async function createTicketAction(
  _prevState: TicketActionState,
  formData: FormData,
): Promise<TicketActionState> {
  if (!isSupabaseConfigured()) {
    return { error: "Supabase environment variables are not configured." };
  }

  const session = await getCurrentSession();
  if (!session) {
    redirect("/login");
  }
  if (session.profile?.role !== "admin") {
    return { error: "Only admins can create tickets." };
  }

  const parsed = createTicketSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description") ?? "",
    customerName: formData.get("customerName"),
    customerPhone: formData.get("customerPhone") || undefined,
    location: formData.get("location"),
    priority: formData.get("priority"),
    assignedTo: formData.get("assignedTo") || undefined,
    dueAt: formData.get("dueAt") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid ticket data." };
  }

  const supabase = await createClient();
  const payload: Record<string, string | null> = {
    title: parsed.data.title,
    description: parsed.data.description,
    customer_name: parsed.data.customerName,
    customer_phone: parsed.data.customerPhone || null,
    location: parsed.data.location,
    priority: parsed.data.priority,
    assigned_to: parsed.data.assignedTo || null,
    created_by: session.userId,
  };

  if (parsed.data.dueAt) {
    payload.due_at = new Date(parsed.data.dueAt).toISOString();
  }

  const { error } = await supabase.from("tickets").insert(payload);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/tickets");
  revalidatePath("/dashboard");
  revalidatePath("/technicians");
  redirect("/tickets?created=1");
}

export async function updateTicketStatusAction(
  ticketId: string,
  status: TicketStatus,
): Promise<TicketActionState> {
  if (!isSupabaseConfigured()) {
    return { error: "Supabase environment variables are not configured." };
  }

  const session = await getCurrentSession();
  if (!session) {
    return { error: "You must be signed in to update a ticket." };
  }

  if (!uuidSchema.safeParse(ticketId).success) {
    return { error: "Invalid ticket ID." };
  }
  const parsedStatus = statusSchema.safeParse(status);
  if (!parsedStatus.success) {
    return { error: "Invalid status value." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tickets")
    .update({ status: parsedStatus.data })
    .eq("id", ticketId)
    .select("id")
    .maybeSingle();

  if (error) {
    return { error: error.message };
  }
  if (!data) {
    return { error: "Ticket not found or you don't have permission to update it." };
  }

  revalidateTicketViews(ticketId);
  return { success: "Status updated.", timestamp: Date.now() };
}

export async function updateTicketAdminAction(
  _prevState: TicketActionState,
  formData: FormData,
): Promise<TicketActionState> {
  if (!isSupabaseConfigured()) {
    return { error: "Supabase environment variables are not configured." };
  }

  const session = await getCurrentSession();
  if (!session) {
    redirect("/login");
  }
  if (session.profile?.role !== "admin") {
    return { error: "Only admins can edit assignment or priority." };
  }

  const parsed = adminUpdateSchema.safeParse({
    ticketId: formData.get("ticketId"),
    priority: formData.get("priority"),
    assignedTo: formData.get("assignedTo") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid update data." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("tickets")
    .update({
      priority: parsed.data.priority,
      assigned_to: parsed.data.assignedTo || null,
    })
    .eq("id", parsed.data.ticketId);

  if (error) {
    return { error: error.message };
  }

  revalidateTicketViews(parsed.data.ticketId);
  return { success: "Ticket details saved.", timestamp: Date.now() };
}

export async function addTicketNoteAction(
  _prevState: TicketActionState,
  formData: FormData,
): Promise<TicketActionState> {
  if (!isSupabaseConfigured()) {
    return { error: "Supabase environment variables are not configured." };
  }

  const session = await getCurrentSession();
  if (!session) {
    redirect("/login");
  }

  const parsed = addNoteSchema.safeParse({
    ticketId: formData.get("ticketId"),
    body: formData.get("body"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid note." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("ticket_notes").insert({
    ticket_id: parsed.data.ticketId,
    author_id: session.userId,
    body: parsed.data.body,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/tickets/${parsed.data.ticketId}`);
  return { success: "Note added.", timestamp: Date.now() };
}

export async function deleteTicketAction(
  ticketId: string,
): Promise<TicketActionState> {
  if (!isSupabaseConfigured()) {
    return { error: "Supabase environment variables are not configured." };
  }

  const session = await getCurrentSession();
  if (!session) {
    redirect("/login");
  }
  if (session.profile?.role !== "admin") {
    return { error: "Only admins can delete tickets." };
  }

  if (!uuidSchema.safeParse(ticketId).success) {
    return { error: "Invalid ticket ID." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("tickets").delete().eq("id", ticketId);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/tickets");
  revalidatePath("/dashboard");
  revalidatePath("/technicians");
  redirect("/tickets?deleted=1");
}
