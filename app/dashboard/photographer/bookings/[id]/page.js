import { notFound } from "next/navigation";
import { requireRole, getMyPhotographer } from "@/lib/auth";
import { getBooking } from "@/lib/data/bookings";
import { uuid } from "@/lib/validation";
import BookingDetail from "@/components/booking/BookingDetail";

export const metadata = { title: "Booking", robots: { index: false } };

export default async function PhotographerBookingPage({ params }) {
  const { id } = await params;
  if (!uuid(id)) notFound();
  const { supabase } = await requireRole(["photographer"], `/dashboard/photographer/bookings/${id}`);
  const ph = await getMyPhotographer();
  const data = await getBooking(supabase, id);
  if (!data || data.booking.photographer_id !== ph?.id) notFound();
  return <BookingDetail data={data} viewer="photographer" />;
}
