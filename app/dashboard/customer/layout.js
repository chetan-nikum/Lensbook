import DashShell from "@/components/DashShell";
import { requireRole } from "@/lib/auth";

export const metadata = { title: "My bookings", robots: { index: false } };

export default async function CustomerLayout({ children }) {
  const { profile } = await requireRole(["customer"], "/dashboard/customer");
  return (
    <DashShell
      title={profile.full_name || "My account"}
      subtitle="Customer"
      links={[
        { href: "/dashboard/customer", label: "My bookings", exact: true },
        { href: "/dashboard/customer/payments", label: "Payments" },
        { href: "/photographers", label: "Find photographers" },
        { href: "/notifications", label: "Notifications" },
        { href: "/account", label: "Profile" },
      ]}
    >
      {children}
    </DashShell>
  );
}
