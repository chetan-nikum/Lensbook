import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { listBookings } from "@/lib/data/bookings";
import BookingTable, { StatusTabs } from "@/components/booking/BookingTable";
import Pagination, { pageFrom } from "@/components/ui/Pagination";
import Empty from "@/components/ui/Empty";
import LegacyImport from "@/components/LegacyImport";
import { BOOKING_STATUSES } from "@/lib/constants";
import { formatINR } from "@/lib/format";

export default async function CustomerDashboard({ searchParams }) {
  const sp = await searchParams;
  const { supabase, user } = await requireRole(["customer"], "/dashboard/customer");
  const status = BOOKING_STATUSES.includes(sp.status) ? sp.status : "all";
  const page = pageFrom(sp);

  const [{ rows, count, pageSize }, { data: all }] = await Promise.all([
    listBookings(supabase, { status, page, customerId: user.id }),
    supabase.from("bookings").select("status, total_amount, amount_paid, end_date").eq("customer_id", user.id),
  ]);
  const today = new Date().toISOString().slice(0, 10);
  const list = all ?? [];
  const upcoming = list.filter((b) => b.status === "confirmed" && b.end_date >= today).length;
  const pending = list.filter((b) => b.status === "pending").length;
  const due = list.filter((b) => ["pending", "confirmed", "completed"].includes(b.status)).reduce((s, b) => s + Math.max(0, b.total_amount - b.amount_paid), 0);

  return (
    <>
      <div className="head-row">
        <h1 className="h1">My bookings</h1>
        <Link className="btn primary" href="/book">New booking</Link>
      </div>
      <div className="stats">
        <div><span className="stat-n">{upcoming}</span><span className="muted">Upcoming confirmed</span></div>
        <div><span className="stat-n">{pending}</span><span className="muted">Waiting for reply</span></div>
        <div><span className="stat-n due">{formatINR(due)}</span><span className="muted">Balance due</span></div>
      </div>
      <LegacyImport />
      <StatusTabs basePath="/dashboard/customer" current={status} />
      {rows.length === 0 ? (
        <Empty title={status === "all" ? "No bookings yet" : `No ${status} bookings`}>
          <p>Find a photographer and send your first booking request.</p>
          <Link className="btn primary" href="/photographers">Browse photographers</Link>
        </Empty>
      ) : (
        <>
          <BookingTable rows={rows} hrefBase="/dashboard/customer/bookings" show="photographer" />
          <Pagination page={page} pageSize={pageSize} count={count} basePath="/dashboard/customer" params={sp} />
        </>
      )}
    </>
  );
}
