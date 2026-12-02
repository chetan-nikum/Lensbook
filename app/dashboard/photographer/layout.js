import DashShell from "@/components/DashShell";
import { requireRole, getMyPhotographer } from "@/lib/auth";

export const metadata = { title: "Photographer dashboard", robots: { index: false } };

export default async function PhotographerLayout({ children }) {
  const { supabase } = await requireRole(["photographer"], "/dashboard/photographer");
  const ph = await getMyPhotographer();
  let pending = 0;
  if (ph) {
    const { count } = await supabase.from("bookings").select("id", { count: "exact", head: true }).eq("photographer_id", ph.id).eq("status", "pending");
    pending = count ?? 0;
  }
  const base = "/dashboard/photographer";
  return (
    <DashShell
      title={ph?.display_name || "Photographer"}
      subtitle={ph?.is_public ? "Profile is live" : "Profile hidden"}
      links={[
        { href: base, label: "Overview", exact: true },
        { href: `${base}/bookings`, label: "Bookings", badge: pending },
        { href: `${base}/availability`, label: "Availability" },
        { href: `${base}/packages`, label: "Packages & pricing" },
        { href: `${base}/portfolio`, label: "Portfolio" },
        { href: `${base}/earnings`, label: "Earnings" },
        { href: `${base}/profile`, label: "Public profile" },
      ]}
    >
      {ph ? children : <p className="alert">Your photographer profile is missing. Please contact support.</p>}
    </DashShell>
  );
}
