-- =============================================================================
-- Field Service Management System - Supabase PostgreSQL Schema & RLS Policies
-- =============================================================================
-- Safe to run in Supabase SQL Editor. Contains NO secrets or hardcoded keys.
-- After signing up your first user in the app (or Auth -> Users), promote them
-- to admin manually using the SQL snippet at the bottom of this file.
-- =============================================================================

-- 1. Extensions
create extension if not exists pgcrypto;

-- 2. Custom Enums (idempotent)
do $$
begin
  create type public.user_role as enum ('admin', 'technician');
exception
  when duplicate_object then null;
end $$;

do $$
begin
  create type public.ticket_priority as enum ('low', 'medium', 'high', 'urgent');
exception
  when duplicate_object then null;
end $$;

do $$
begin
  create type public.ticket_status as enum ('open', 'in_progress', 'resolved');
exception
  when duplicate_object then null;
end $$;

-- 3. Profiles Table (extends auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null default '',
  phone text,
  role public.user_role not null default 'technician',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Helper Function for RLS (avoids infinite recursion on public.profiles)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
      and is_active = true
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- 5. Auto-create Profile on Auth Signup (always defaults to 'technician')
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1)),
    'technician'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Prevent non-admins from escalating their own role or modifying locked fields
create or replace function public.handle_profile_before_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if new.role is distinct from old.role
       or new.is_active is distinct from old.is_active
       or new.email is distinct from old.email
       or new.id is distinct from old.id then
      raise exception 'Only admins can change role, active status, or email.';
    end if;
  end if;

  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_before_update on public.profiles;
create trigger trg_profiles_before_update
  before update on public.profiles
  for each row execute function public.handle_profile_before_update();

-- 6. SLA Policies (Priority -> Deadline Hours)
create table if not exists public.sla_policies (
  priority public.ticket_priority primary key,
  sla_hours integer not null check (sla_hours > 0),
  label text not null,
  updated_at timestamptz not null default now()
);

insert into public.sla_policies (priority, sla_hours, label) values
  ('urgent', 4,  'Urgent (4 hrs)'),
  ('high',   12, 'High (12 hrs)'),
  ('medium', 24, 'Medium (24 hrs)'),
  ('low',    72, 'Low (72 hrs)')
on conflict (priority) do nothing;

-- 7. Tickets Table
create table if not exists public.tickets (
  id uuid primary key default gen_random_uuid(),
  ticket_number bigint generated always as identity unique,
  title text not null check (char_length(trim(title)) >= 3),
  description text not null default '',
  customer_name text not null check (char_length(trim(customer_name)) >= 2),
  customer_phone text,
  location text not null check (char_length(trim(location)) >= 3),
  priority public.ticket_priority not null default 'medium',
  status public.ticket_status not null default 'open',
  assigned_to uuid references public.profiles(id) on delete set null,
  created_by uuid not null references public.profiles(id) on delete restrict,
  due_at timestamptz not null,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_tickets_status on public.tickets(status);
create index if not exists idx_tickets_priority on public.tickets(priority);
create index if not exists idx_tickets_assigned_to on public.tickets(assigned_to);
create index if not exists idx_tickets_due_at on public.tickets(due_at);
create index if not exists idx_tickets_created_at on public.tickets(created_at desc);

-- Ticket Trigger: Priority SLA Deadline, resolved_at, and Technician Field Guard
create or replace function public.handle_ticket_before_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sla_hours integer;
begin
  if tg_op = 'INSERT' then
    if auth.uid() is not null then
      new.created_by := auth.uid();
    end if;

    new.created_at := coalesce(new.created_at, now());
    new.updated_at := now();

    if new.due_at is null then
      select sla_hours into v_sla_hours
      from public.sla_policies
      where priority = new.priority;

      v_sla_hours := coalesce(v_sla_hours, 24);
      new.due_at := new.created_at + make_interval(hours => v_sla_hours);
    end if;

    if new.status = 'resolved' then
      new.resolved_at := coalesce(new.resolved_at, now());
    else
      new.resolved_at := null;
    end if;

    return new;
  end if;

  -- UPDATE path
  if auth.uid() is not null and not public.is_admin() then
    -- Technicians can only change ticket status on their assigned tickets
    if new.title is distinct from old.title
       or new.description is distinct from old.description
       or new.customer_name is distinct from old.customer_name
       or new.customer_phone is distinct from old.customer_phone
       or new.location is distinct from old.location
       or new.priority is distinct from old.priority
       or new.assigned_to is distinct from old.assigned_to
       or new.created_by is distinct from old.created_by
       or new.due_at is distinct from old.due_at
       or new.created_at is distinct from old.created_at then
      raise exception 'Technicians can only update ticket status.';
    end if;
  end if;

  -- Recalculate SLA deadline when admin changes priority without manually editing due_at
  if new.priority is distinct from old.priority
     and new.due_at is not distinct from old.due_at
     and new.status <> 'resolved' then
    select sla_hours into v_sla_hours
    from public.sla_policies
    where priority = new.priority;

    v_sla_hours := coalesce(v_sla_hours, 24);
    new.due_at := old.created_at + make_interval(hours => v_sla_hours);
  end if;

  -- Manage resolved_at automatically
  if new.status = 'resolved' and old.status <> 'resolved' then
    new.resolved_at := now();
  elsif new.status <> 'resolved' and old.status = 'resolved' then
    new.resolved_at := null;
  end if;

  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_tickets_before_write on public.tickets;
create trigger trg_tickets_before_write
  before insert or update on public.tickets
  for each row execute function public.handle_ticket_before_write();

-- 8. Ticket Notes (Field updates & work logs)
create table if not exists public.ticket_notes (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.tickets(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete restrict,
  body text not null check (char_length(trim(body)) >= 1),
  created_at timestamptz not null default now()
);

create index if not exists idx_ticket_notes_ticket_id on public.ticket_notes(ticket_id, created_at desc);

-- 9. RLS-Safe View with Dynamic Overdue Flag
create or replace view public.tickets_view
with (security_invoker = true)
as
select
  t.id,
  t.ticket_number,
  t.title,
  t.description,
  t.customer_name,
  t.customer_phone,
  t.location,
  t.priority,
  t.status,
  t.assigned_to,
  t.created_by,
  t.due_at,
  t.resolved_at,
  t.created_at,
  t.updated_at,
  (t.status <> 'resolved' and t.due_at < now()) as is_overdue
from public.tickets t;

grant select on public.tickets_view to authenticated;

-- 10. Dashboard RPC Functions (RLS-safe)
create or replace function public.get_dashboard_summary()
returns table (
  total_tickets bigint,
  open_tickets bigint,
  in_progress_tickets bigint,
  resolved_tickets bigint,
  overdue_tickets bigint,
  avg_resolution_hours numeric
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    count(*)::bigint as total_tickets,
    count(*) filter (where status = 'open')::bigint as open_tickets,
    count(*) filter (where status = 'in_progress')::bigint as in_progress_tickets,
    count(*) filter (where status = 'resolved')::bigint as resolved_tickets,
    count(*) filter (where status <> 'resolved' and due_at < now())::bigint as overdue_tickets,
    round(
      avg(extract(epoch from (resolved_at - created_at)) / 3600.0)
      filter (where status = 'resolved' and resolved_at is not null),
      2
    ) as avg_resolution_hours
  from public.tickets;
$$;

revoke all on function public.get_dashboard_summary() from public;
grant execute on function public.get_dashboard_summary() to authenticated;

create or replace function public.get_technician_workload()
returns table (
  technician_id uuid,
  technician_name text,
  technician_email text,
  open_count bigint,
  in_progress_count bigint,
  resolved_count bigint,
  overdue_count bigint,
  active_count bigint
)
language plpgsql
stable
security invoker
set search_path = ''
as $$
begin
  if not public.is_admin() then
    return;
  end if;

  return query
  select
    p.id as technician_id,
    p.full_name as technician_name,
    p.email as technician_email,
    count(t.id) filter (where t.status = 'open')::bigint as open_count,
    count(t.id) filter (where t.status = 'in_progress')::bigint as in_progress_count,
    count(t.id) filter (where t.status = 'resolved')::bigint as resolved_count,
    count(t.id) filter (where t.status <> 'resolved' and t.due_at < now())::bigint as overdue_count,
    count(t.id) filter (where t.status in ('open', 'in_progress'))::bigint as active_count
  from public.profiles p
  left join public.tickets t on t.assigned_to = p.id
  where p.role = 'technician'
    and p.is_active = true
  group by p.id, p.full_name, p.email
  order by active_count desc, p.full_name asc;
end;
$$;

revoke all on function public.get_technician_workload() from public;
grant execute on function public.get_technician_workload() to authenticated;

-- 11. Enable Row Level Security (RLS) on All Tables
alter table public.profiles enable row level security;
alter table public.sla_policies enable row level security;
alter table public.tickets enable row level security;
alter table public.ticket_notes enable row level security;

-- ---- profiles policies ----
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id or public.is_admin());

drop policy if exists "profiles_update_own_or_admin" on public.profiles;
create policy "profiles_update_own_or_admin"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

-- ---- sla_policies policies ----
drop policy if exists "sla_select_authenticated" on public.sla_policies;
create policy "sla_select_authenticated"
  on public.sla_policies for select
  to authenticated
  using (true);

drop policy if exists "sla_admin_manage" on public.sla_policies;
create policy "sla_admin_manage"
  on public.sla_policies for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---- tickets policies ----
drop policy if exists "tickets_select_admin_or_assigned" on public.tickets;
create policy "tickets_select_admin_or_assigned"
  on public.tickets for select
  to authenticated
  using (public.is_admin() or assigned_to = auth.uid());

drop policy if exists "tickets_insert_admin_only" on public.tickets;
create policy "tickets_insert_admin_only"
  on public.tickets for insert
  to authenticated
  with check (public.is_admin() and created_by = auth.uid());

drop policy if exists "tickets_update_admin_or_assigned" on public.tickets;
create policy "tickets_update_admin_or_assigned"
  on public.tickets for update
  to authenticated
  using (public.is_admin() or assigned_to = auth.uid())
  with check (public.is_admin() or assigned_to = auth.uid());

drop policy if exists "tickets_delete_admin_only" on public.tickets;
create policy "tickets_delete_admin_only"
  on public.tickets for delete
  to authenticated
  using (public.is_admin());

-- ---- ticket_notes policies ----
drop policy if exists "notes_select_admin_or_assigned" on public.ticket_notes;
create policy "notes_select_admin_or_assigned"
  on public.ticket_notes for select
  to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.tickets t
      where t.id = ticket_id
        and t.assigned_to = auth.uid()
    )
  );

drop policy if exists "notes_insert_admin_or_assigned" on public.ticket_notes;
create policy "notes_insert_admin_or_assigned"
  on public.ticket_notes for insert
  to authenticated
  with check (
    author_id = auth.uid()
    and (
      public.is_admin()
      or exists (
        select 1 from public.tickets t
        where t.id = ticket_id
          and t.assigned_to = auth.uid()
      )
    )
  );

drop policy if exists "notes_delete_admin_only" on public.ticket_notes;
create policy "notes_delete_admin_only"
  on public.ticket_notes for delete
  to authenticated
  using (public.is_admin());

-- =============================================================================
-- ONE-TIME MANUAL STEP: Promote your first user to Admin (run separately)
-- =============================================================================
-- update public.profiles
-- set role = 'admin'
-- where email = 'your-admin@example.com';
