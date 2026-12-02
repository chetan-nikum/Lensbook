import { getSession, dashboardPathFor } from "@/lib/auth";
import NavClient from "./NavClient";

// Server part of the navigation: knows who is signed in and their unread count.
export default async function Nav() {
  let user = null;
  let unread = 0;
  try {
    const { supabase, user: u, profile } = await getSession();
    if (u && profile) {
      user = { id: u.id, name: profile.full_name || u.email, role: profile.role, dashboard: dashboardPathFor(profile.role), avatar: profile.avatar_url };
      const { count } = await supabase.from("notifications").select("id", { count: "exact", head: true }).is("read_at", null);
      unread = count ?? 0;
    }
  } catch {
    // Supabase not configured or unreachable: render the public nav.
  }
  return <NavClient user={user} unread={unread} />;
}
