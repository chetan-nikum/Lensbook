import DashShell from "@/components/DashShell";
import { requireRole } from "@/lib/auth";

export const metadata = { title: "Admin", robots: { index: false } };

// Every admin page is behind this server-side role check.
export default async function AdminLayout({ children }) {
  const { profile, supabase } = await requireRole(["admin"], "/admin");
  const { count } = await supabase.from("reports").select("id", { count: "exact", head: true }).eq("status", "open");
  return (
    <DashShell
      title={profile.full_name || "Admin"}
      subtitle="Administrator"
      links={[
        { href: "/admin", label: "Overview", exact: true },
        { href: "/admin/users", label: "Accounts" },
        { href: "/admin/photographers", label: "Photographers" },
        { href: "/admin/bookings", label: "Bookings" },
        { href: "/admin/payments", label: "Payments" },
        { href: "/admin/categories", label: "Categories" },
        { href: "/admin/content", label: "Reviews & photos" },
        { href: "/admin/reports", label: "Reports", badge: count || 0 },
        { href: "/admin/activity", label: "Activity log" },
      ]}
    >
      {children}
    </DashShell>
  );
}
