import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";

export interface AuthSession {
  userId: string;
  email: string;
  profile: Profile | null;
}

export async function getCurrentSession(): Promise<AuthSession | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle<Profile>();

  return {
    userId: user.id,
    email: user.email ?? "",
    profile: profile ?? null,
  };
}

export async function requireAuth(): Promise<AuthSession> {
  if (!isSupabaseConfigured()) {
    redirect("/");
  }

  const session = await getCurrentSession();
  if (!session) {
    redirect("/login");
  }

  if (session.profile && !session.profile.is_active) {
    redirect("/login?error=account_disabled");
  }

  return session;
}

export async function requireAdmin(): Promise<AuthSession> {
  const session = await requireAuth();
  if (session.profile?.role !== "admin") {
    redirect("/dashboard?error=admin_only");
  }
  return session;
}
