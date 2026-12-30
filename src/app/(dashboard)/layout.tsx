import { AppShell } from "@/components/layout/app-shell";
import { requireAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireAuth();
  const displayName =
    session.profile?.full_name || session.email.split("@")[0] || "User";
  const role = session.profile?.role ?? "technician";

  return (
    <AppShell
      userName={displayName}
      userEmail={session.email}
      role={role}
    >
      {children}
    </AppShell>
  );
}
