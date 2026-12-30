import Link from "next/link";
import { AlertTriangle, Clock, FolderOpen, PlayCircle } from "lucide-react";
import { formatDurationHours } from "@/lib/format";
import type { DashboardSummary } from "@/lib/types";

interface StatCardsProps {
  summary: DashboardSummary;
}

export function StatCards({ summary }: StatCardsProps) {
  const openCount = Number(summary.open_tickets ?? 0);
  const inProgressCount = Number(summary.in_progress_tickets ?? 0);
  const overdueCount = Number(summary.overdue_tickets ?? 0);
  const resolvedCount = Number(summary.resolved_tickets ?? 0);
  const totalCount = Number(summary.total_tickets ?? 0);

  const cards = [
    {
      label: "Open Tickets",
      value: String(openCount),
      hint: `${totalCount} total logged`,
      href: "/tickets?status=open",
      icon: FolderOpen,
      iconBg: "bg-sky-50 text-sky-700",
      borderClass: "border-slate-200 hover:border-sky-300",
      valueClass: "text-slate-900",
    },
    {
      label: "In Progress",
      value: String(inProgressCount),
      hint: `${resolvedCount} resolved`,
      href: "/tickets?status=in_progress",
      icon: PlayCircle,
      iconBg: "bg-amber-50 text-amber-700",
      borderClass: "border-slate-200 hover:border-amber-300",
      valueClass: "text-slate-900",
    },
    {
      label: "Overdue",
      value: String(overdueCount),
      hint: overdueCount > 0 ? "Needs attention" : "All on track",
      href: "/tickets?overdue=true",
      icon: AlertTriangle,
      iconBg:
        overdueCount > 0
          ? "bg-rose-100 text-rose-700"
          : "bg-emerald-50 text-emerald-700",
      borderClass:
        overdueCount > 0
          ? "border-rose-200 bg-rose-50/40 hover:border-rose-300"
          : "border-slate-200 hover:border-emerald-300",
      valueClass: overdueCount > 0 ? "text-rose-700" : "text-slate-900",
    },
    {
      label: "Avg Resolution",
      value: formatDurationHours(summary.avg_resolution_hours),
      hint:
        resolvedCount > 0
          ? `Across ${resolvedCount} resolved`
          : "No resolved tickets yet",
      href: "/tickets?status=resolved",
      icon: Clock,
      iconBg: "bg-violet-50 text-violet-700",
      borderClass: "border-slate-200 hover:border-violet-300",
      valueClass: "text-slate-900",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <Link
            key={card.label}
            href={card.href}
            className={`group rounded-2xl border bg-white p-4 shadow-sm transition sm:p-5 ${card.borderClass}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500 sm:text-sm">
                {card.label}
              </span>
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${card.iconBg}`}
              >
                <Icon className="h-4 w-4" />
              </span>
            </div>
            <p
              className={`mt-3 text-2xl font-semibold tracking-tight sm:text-3xl ${card.valueClass}`}
            >
              {card.value}
            </p>
            <p className="mt-1 text-xs text-slate-500">{card.hint}</p>
          </Link>
        );
      })}
    </div>
  );
}
