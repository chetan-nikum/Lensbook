import { requireRole } from "@/lib/auth";
import PaymentDashboard from "@/components/PaymentDashboard";

export const metadata = { title: "Payments", robots: { index: false } };

export default async function CustomerPayments() {
  const { supabase, user } = await requireRole(["customer"], "/dashboard/customer/payments");
  const { data: bookings, error } = await supabase
    .from("bookings")
    .select("id, ref, event_date, end_date, status, contact_name, contact_phone, venue, event_type, package_name, total_amount, advance_amount, amount_paid, amount_refunded, refund_status, photographer:photographers(display_name)")
    .eq("customer_id", user.id)
    .order("event_date", { ascending: true })
    .limit(200);
  const ids = (bookings ?? []).map((b) => b.id);
  const { data: payments } = ids.length
    ? await supabase.from("payments").select("*").in("booking_id", ids).order("created_at")
    : { data: [] };

  return (
    <>
      <h1 className="h1">Payments</h1>
      <p className="lede">See what has been paid, what is still due, and refunds on cancelled bookings.</p>
      {error ? <p className="alert">We could not load your payments. Please refresh.</p> : <PaymentDashboard bookings={bookings ?? []} payments={payments ?? []} />}
    </>
  );
}
