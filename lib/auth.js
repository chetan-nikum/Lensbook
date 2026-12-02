import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const DASHBOARD_FOR = {
  customer: "/dashboard/customer",
  photographer: "/dashboard/photographer",
  admin: "/admin",
};

export function dashboardPathFor(role) {
  return DASHBOARD_FOR[role] || "/dashboard/customer";
}

// One auth lookup per request. getUser() validates the JWT with Supabase Auth,
// unlike getSession() which only reads the cookie.
export const getSession = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const user = data?.user ?? null;
  if (!user) return { supabase, user: null, profile: null };
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  return { supabase, user, profile: profile ?? null };
});

export async function requireUser(nextPath = "/dashboard") {
  const session = await getSession();
  if (!session.user) redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  if (!session.profile) redirect("/account?setup=1");
  return session;
}

// Server-side role gate used by every dashboard layout and page.
export async function requireRole(roles, nextPath) {
  const session = await requireUser(nextPath);
  if (session.profile.status !== "active") redirect("/account?inactive=1");
  if (!roles.includes(session.profile.role)) redirect(dashboardPathFor(session.profile.role));
  return session;
}

export const getMyPhotographer = cache(async () => {
  const { supabase, user } = await getSession();
  if (!user) return null;
  const { data } = await supabase.from("photographers").select("*").eq("user_id", user.id).maybeSingle();
  return data ?? null;
});
