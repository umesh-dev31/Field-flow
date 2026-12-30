import { redirect } from "next/navigation";
import {
  CheckCircle2,
  CircleDashed,
  Database,
  KeyRound,
  LayoutDashboard,
  ShieldCheck,
  Ticket,
  Wrench,
} from "lucide-react";
import { getCurrentSession } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const configured = isSupabaseConfigured();

  if (configured) {
    const session = await getCurrentSession();
    redirect(session ? "/dashboard" : "/login");
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center px-4 py-12 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 text-white">
            <Wrench className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              FieldFlow Setup
            </h1>
            <p className="text-sm text-slate-500">
              App is ready — connect Supabase to launch
            </p>
          </div>
        </div>

        <div className="mt-6 space-y-3">
          <StatusRow
            done
            icon={<ShieldCheck className="h-4 w-4" />}
            title="Auth, Role Guards & Mobile Shell"
            description="Admin & Technician login, signup, logout, and protected routes are built."
          />
          <StatusRow
            done
            icon={<Ticket className="h-4 w-4" />}
            title="Tickets, SLA Deadlines, Status & Notes"
            description="Create/assign, filters, overdue badges, status workflow, and field logs are built."
          />
          <StatusRow
            done
            icon={<LayoutDashboard className="h-4 w-4" />}
            title="Dashboard & Technician Workload"
            description="KPI cards, average resolution time, and workload breakdown are built."
          />
          <StatusRow
            done={false}
            icon={<Database className="h-4 w-4" />}
            title="1. Run Database Schema in Supabase"
            description="Paste and run supabase/schema.sql in Supabase Dashboard → SQL Editor."
          />
          <StatusRow
            done={false}
            icon={<KeyRound className="h-4 w-4" />}
            title="2. Add .env.local & Restart Dev Server"
            description="Copy .env.example to .env.local, add your Supabase Project URL and Anon/Publishable Key, then restart npm run dev."
          />
        </div>

        <div className="mt-6 rounded-xl bg-slate-50 p-4 text-xs text-slate-600">
          <p className="font-medium text-slate-800">
            Example{" "}
            <code className="rounded bg-slate-200/80 px-1.5 py-0.5 text-slate-800">
              .env.local
            </code>{" "}
            format
          </p>
          <pre className="mt-2 overflow-x-auto rounded-lg bg-slate-900 p-3 text-[11px] text-slate-100">
{`NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-or-publishable-key`}
          </pre>
          <p className="mt-2">
            No keys are hardcoded in source code. After saving{" "}
            <code className="rounded bg-slate-200/80 px-1.5 py-0.5 text-slate-800">
              .env.local
            </code>
            , stop (<code className="font-semibold">Ctrl+C</code>) and re-run{" "}
            <code className="rounded bg-slate-200/80 px-1.5 py-0.5 text-slate-800">
              npm run dev
            </code>
            , then refresh this page — you&apos;ll be redirected to{" "}
            <code className="rounded bg-slate-200/80 px-1.5 py-0.5 text-slate-800">
              /login
            </code>
            .
          </p>
        </div>
      </div>
    </main>
  );
}

function StatusRow({
  done,
  icon,
  title,
  description,
}: {
  done: boolean;
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/60 p-3.5">
      <div
        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
          done
            ? "bg-emerald-50 text-emerald-700"
            : "bg-amber-50 text-amber-700"
        }`}
      >
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-medium text-slate-900">{title}</h2>
          {done ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          ) : (
            <CircleDashed className="h-4 w-4 shrink-0 text-amber-500" />
          )}
        </div>
        <p className="mt-0.5 text-xs text-slate-500">{description}</p>
      </div>
    </div>
  );
}
