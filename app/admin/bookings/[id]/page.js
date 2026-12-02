import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { getBooking } from "@/lib/data/bookings";
import { uuid } from "@/lib/validation";
import BookingDetail from "@/components/booking/BookingDetail";

export default async function AdminBookingPage({ params }) {
  const { id } = await params;
  if (!uuid(id)) notFound();
  const { supabase } = await requireRole(["admin"], `/admin/bookings/${id}`);
  const data = await getBooking(supabase, id);
  if (!data) notFound();
  const { data: history } = await supabase.from("audit_log").select("*").eq("entity", "booking").eq("entity_id", id).order("created_at");
  return <BookingDetail data={data} viewer="admin" history={history ?? []} />;
}
