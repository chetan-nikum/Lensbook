import { redirect } from "next/navigation";
import { requireUser, dashboardPathFor } from "@/lib/auth";

// /dashboard sends each person to the dashboard for their role.
export default async function DashboardRedirect() {
  const { profile } = await requireUser("/dashboard");
  if (profile.status !== "active") redirect("/account?inactive=1");
  redirect(dashboardPathFor(profile.role));
}
