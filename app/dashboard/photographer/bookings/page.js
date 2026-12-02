import { requireRole, getMyPhotographer } from "@/lib/auth";
import { listBookings } from "@/lib/data/bookings";
import BookingTable, { StatusTabs } from "@/components/booking/BookingTable";
import Pagination, { pageFrom } from "@/components/ui/Pagination";
import Empty from "@/components/ui/Empty";
import { BOOKING_STATUSES } from "@/lib/constants";

export default async function PhotographerBookings({ searchParams }) {
  const sp = await searchParams;
  const { supabase } = await requireRole(["photographer"], "/dashboard/photographer/bookings");
  const ph = await getMyPhotographer();
  const status = BOOKING_STATUSES.includes(sp.status) ? sp.status : "all";
  const page = pageFrom(sp);
  const { rows, count, pageSize } = await listBookings(supabase, { photographerId: ph.id, status, page });
  return (
    <>
      <h1 className="h1">Bookings</h1>
      <StatusTabs basePath="/dashboard/photographer/bookings" current={status} />
      {rows.length === 0 ? <Empty title="Nothing here yet">Bookings matching this filter will show here.</Empty> : (
        <>
          <BookingTable rows={rows} hrefBase="/dashboard/photographer/bookings" show="customer" />
          <Pagination page={page} pageSize={pageSize} count={count} basePath="/dashboard/photographer/bookings" params={sp} />
        </>
      )}
    </>
  );
}
