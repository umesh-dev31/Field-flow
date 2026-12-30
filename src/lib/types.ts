export type UserRole = "admin" | "technician";
export type TicketPriority = "low" | "medium" | "high" | "urgent";
export type TicketStatus = "open" | "in_progress" | "resolved";

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface SlaPolicy {
  priority: TicketPriority;
  sla_hours: number;
  label: string;
  updated_at: string;
}

export interface Ticket {
  id: string;
  ticket_number: number;
  title: string;
  description: string;
  customer_name: string;
  customer_phone: string | null;
  location: string;
  priority: TicketPriority;
  status: TicketStatus;
  assigned_to: string | null;
  created_by: string;
  due_at: string;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TicketWithMeta extends Ticket {
  is_overdue: boolean;
}

export interface TicketNote {
  id: string;
  ticket_id: string;
  author_id: string;
  body: string;
  created_at: string;
}

export interface DashboardSummary {
  total_tickets: number;
  open_tickets: number;
  in_progress_tickets: number;
  resolved_tickets: number;
  overdue_tickets: number;
  avg_resolution_hours: number | null;
}

export interface TechnicianWorkload {
  technician_id: string;
  technician_name: string;
  technician_email: string;
  open_count: number;
  in_progress_count: number;
  resolved_count: number;
  overdue_count: number;
  active_count: number;
}
