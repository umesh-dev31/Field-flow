# FieldFlow — Field Service Management System

A mobile-friendly Field Service Management System built with **Next.js 16 (App Router)**, **TypeScript**, **Tailwind CSS v4**, **Supabase (Auth + PostgreSQL + RLS)**, and ready for **Vercel** deployment.

## Features
- **Admin & Technician Auth:** Supabase Auth with role-based access enforced by PostgreSQL **Row Level Security (RLS)** and Next.js 16 `proxy.ts`.
- **Ticket Creation & Assignment:** Admins create tickets with customer info, service location, priority, and technician assignment.
- **Status Workflow:** `Open` → `In Progress` → `Resolved` with automatic `resolved_at` timestamps and field work notes.
- **Priority SLA Deadlines & Overdue Flag:** Configurable `sla_policies` (`urgent`: 4h, `high`: 12h, `medium`: 24h, `low`: 72h) automatically calculate `due_at`. Dynamic `is_overdue` flag comes from the RLS-safe `tickets_view`.
- **Live Dashboard:** Open tickets, in progress, overdue count, average resolution time, upcoming/overdue queue, and technician workload breakdown.
- **Mobile-Friendly UI:** Stacked ticket cards, touch-friendly status buttons, clickable `tel:` phone links, and bottom mobile navigation bar.

## Security Model
- **No hardcoded keys:** All credentials come from environment variables (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`). No `service_role` key is required by the app.
- **RLS on all tables:** `profiles`, `sla_policies`, `tickets`, `ticket_notes`.
- **No privilege escalation:** Signup trigger always assigns `role = 'technician'`. A `BEFORE UPDATE` trigger prevents non-admins from changing roles or modifying locked ticket fields.
- **Safe views & RPCs:** `tickets_view` uses `security_invoker = true`, and dashboard RPCs respect the caller's RLS scope.

## Local Setup
1. **Create a Supabase project** and run [`supabase/schema.sql`](supabase/schema.sql) in the **SQL Editor**.
2. **Verify Email Auth** is enabled under **Authentication → Providers → Email**.
3. **Configure environment variables:**
   ```bash
   cp .env.example .env.local
   ```
   Fill in your Supabase **Project URL** and **Anon / Publishable Key** from **Project Settings → API**.
4. **Install dependencies & start dev server:**
   ```bash
   npm install
   npm run dev
   ```
5. **Create your first Admin account:**
   - Sign up at `http://localhost:3000/signup`.
   - Promote that user in Supabase **SQL Editor**:
     ```sql
     update public.profiles
     set role = 'admin'
     where email = 'your-admin@example.com';
     ```
6. **Create a Technician account** via `/signup` (leave role as `technician`).

## Scripts
- `npm run dev` — start local dev server
- `npm run typecheck` — TypeScript check (`tsc --noEmit`)
- `npm run lint` — ESLint
- `npm run build` — production build

## Deploy to Vercel
1. Push this repository to GitHub / GitLab / Bitbucket (`.env.local` is gitignored).
2. Import the project in **Vercel**.
3. Add Environment Variables in **Vercel → Project Settings → Environment Variables**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Deploy.
5. In **Supabase → Authentication → URL Configuration**, add your production domain:
   - **Site URL:** `https://your-app.vercel.app`
   - **Redirect URLs:** `https://your-app.vercel.app/auth/callback`
