import { requireRole, getMyPhotographer } from "@/lib/auth";
import AvailabilityManager from "@/components/AvailabilityManager";

export default async function AvailabilityPage() {
  const { supabase } = await requireRole(["photographer"], "/dashboard/photographer/availability");
  const ph = await getMyPhotographer();
  const today = new Date().toISOString().slice(0, 10);
  const to = new Date(Date.now() + 400 * 86400000).toISOString().slice(0, 10);
  const [{ data: blocked }, { data: busy }] = await Promise.all([
    supabase.from("unavailable_dates").select("day, note").eq("photographer_id", ph.id).gte("day", today).order("day"),
    supabase.rpc("photographer_busy_dates", { p_photographer: ph.id, p_from: today, p_to: to }),
  ]);
  const booked = (busy ?? []).filter((d) => d.reason === "booked").map((d) => d.day);
  return (
    <>
      <h1 className="h1">Availability</h1>
      <p className="lede">Click a date to block it (for holidays or outside work). Click again to open it. Booked dates are locked automatically.</p>
      <AvailabilityManager blocked={blocked ?? []} booked={booked} />
    </>
  );
}
