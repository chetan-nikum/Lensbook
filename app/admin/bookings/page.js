import { requireRole } from "@/lib/auth";
import { listBookings } from "@/lib/data/bookings";
import BookingTable, { StatusTabs } from "@/components/booking/BookingTable";
import Pagination, { pageFrom } from "@/components/ui/Pagination";
import Empty from "@/components/ui/Empty";
import { BOOKING_STATUSES } from "@/lib/constants";

export default async function AdminBookings({ searchParams }) {
  const sp = await searchParams;
  const { supabase } = await requireRole(["admin"], "/admin/bookings");
  const status = BOOKING_STATUSES.includes(sp.status) ? sp.status : "all";
  const page = pageFrom(sp);
  const { rows, count, pageSize } = await listBookings(supabase, { status, page, q: sp.q, pageSize: 20 });
  return (
    <>
      <h1 className="h1">All bookings</h1>
      <form className="filters" method="get">
        <label>Booking number<input name="q" defaultValue={sp.q || ""} placeholder="BK-2001" /></label>
        {status !== "all" && <input type="hidden" name="status" value={status} />}
        <div className="filter-actions"><button className="btn primary">Find</button></div>
      </form>
      <StatusTabs basePath="/admin/bookings" current={status} />
      {rows.length === 0 ? <Empty>No bookings match.</Empty> : (
        <>
          <BookingTable rows={rows} hrefBase="/admin/bookings" show="both" />
          <Pagination page={page} pageSize={pageSize} count={count} basePath="/admin/bookings" params={sp} />
        </>
      )}
    </>
  );
}
