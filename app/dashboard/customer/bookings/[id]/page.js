import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { getBooking } from "@/lib/data/bookings";
import { uuid } from "@/lib/validation";
import BookingDetail from "@/components/booking/BookingDetail";

export const metadata = { title: "Booking", robots: { index: false } };

export default async function CustomerBookingPage({ params }) {
  const { id } = await params;
  if (!uuid(id)) notFound();
  const { supabase, user } = await requireRole(["customer"], `/dashboard/customer/bookings/${id}`);
  const data = await getBooking(supabase, id);
  if (!data || data.booking.customer_id !== user.id) notFound();
  const { data: packages } = await supabase.from("packages").select("id, name, price").eq("photographer_id", data.booking.photographer_id).eq("is_active", true).order("price");
  return <BookingDetail data={data} viewer="customer" packages={packages ?? []} />;
}
