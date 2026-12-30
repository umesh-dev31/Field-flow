export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatDurationHours(hours: number | null | undefined): string {
  if (hours === null || hours === undefined || Number.isNaN(Number(hours))) {
    return "—";
  }
  const value = Number(hours);
  if (value < 1) {
    return `${Math.max(1, Math.round(value * 60))}m`;
  }
  if (value < 24) {
    return `${value.toFixed(1)}h`;
  }
  const days = Math.floor(value / 24);
  const remHours = Math.round(value % 24);
  return remHours > 0 ? `${days}d ${remHours}h` : `${days}d`;
}

export function getDeadlineSummary(
  dueAt: string,
  status: "open" | "in_progress" | "resolved",
): { label: string; isOverdue: boolean } {
  if (status === "resolved") {
    return { label: "Completed", isOverdue: false };
  }
  const diffMs = new Date(dueAt).getTime() - Date.now();
  const absHours = Math.abs(diffMs) / (1000 * 60 * 60);

  if (diffMs < 0) {
    return {
      label: `Overdue by ${formatDurationHours(absHours)}`,
      isOverdue: true,
    };
  }
  return {
    label: `Due in ${formatDurationHours(absHours)}`,
    isOverdue: false,
  };
}
