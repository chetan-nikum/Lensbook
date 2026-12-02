import Link from "next/link";
import { requireRole, getMyPhotographer } from "@/lib/auth";
import { listBookings } from "@/lib/data/bookings";
import BookingTable from "@/components/booking/BookingTable";
import { StatusForm } from "@/components/booking/BookingForms";
import Empty from "@/components/ui/Empty";
import { formatINR, formatDateRange } from "@/lib/format";

export default async function PhotographerHome() {
  const { supabase } = await requireRole(["photographer"], "/dashboard/photographer");
  const ph = await getMyPhotographer();
  if (!ph) return null;

  const monthStart = new Date(); monthStart.setDate(1);
  const [pending, upcoming, completed, pk, imgs, pays] = await Promise.all([
    listBookings(supabase, { photographerId: ph.id, status: "pending", upcoming: true, pageSize: 20 }),
    listBookings(supabase, { photographerId: ph.id, status: "confirmed", upcoming: true, pageSize: 5 }),
    listBookings(supabase, { photographerId: ph.id, status: "completed", pageSize: 5 }),
    supabase.from("packages").select("id", { count: "exact", head: true }).eq("photographer_id", ph.id).eq("is_active", true),
    supabase.from("portfolio_images").select("id", { count: "exact", head: true }).eq("photographer_id", ph.id),
    supabase.from("payments").select("amount, kind, booking:bookings!inner(photographer_id)").eq("booking.photographer_id", ph.id).gte("created_at", monthStart.toISOString()),
  ]);
  const monthNet = (pays.data ?? []).reduce((s, p) => s + (p.kind === "refund" ? -p.amount : p.amount), 0);

  const todo = [
    !ph.bio && { href: "/dashboard/photographer/profile", text: "Write a short bio and pick your specialties" },
    !pk.count && { href: "/dashboard/photographer/packages", text: "Add at least one package with a price" },
    !imgs.count && { href: "/dashboard/photographer/portfolio", text: "Upload 4–6 portfolio photos" },
    !ph.is_public && { href: "/dashboard/photographer/profile", text: "Publish your profile so customers can find you" },
  ].filter(Boolean);

  return (
    <>
      <div className="head-row">
        <h1 className="h1">Overview</h1>
        <Link className="btn" href={`/photographers/${ph.slug}`}>View public profile</Link>
      </div>
      {ph.is_demo && <p className="demo-banner">This account manages a <strong>demonstration profile</strong>. Its portfolio uses credited stock photos.</p>}
      {todo.length > 0 && (
        <div className="note">
          <h3>Finish setting up</h3>
          <ul>{todo.map((t) => <li key={t.text}><Link className="textlink" href={t.href}>{t.text}</Link></li>)}</ul>
        </div>
      )}
      <div className="stats">
        <div><span className="stat-n">{pending.count}</span><span className="muted">New requests</span></div>
        <div><span className="stat-n">{upcoming.count}</span><span className="muted">Upcoming</span></div>
        <div><span className="stat-n">{completed.count}</span><span className="muted">Completed</span></div>
        <div><span className="stat-n">{formatINR(monthNet)}</span><span className="muted">Received this month</span></div>
      </div>

      <h2>Booking requests</h2>
      {pending.rows.length === 0 ? (
        <Empty>No new requests. New ones show up here and in your notifications.</Empty>
      ) : (
        <ul className="requests">
          {pending.rows.map((b) => (
            <li key={b.id} className="panel">
              <div>
                <Link className="rowbtn" href={`/dashboard/photographer/bookings/${b.id}`}>{b.ref}</Link>
                <p><strong>{formatDateRange(b.event_date, b.end_date)}</strong> · {b.event_type} · {b.package_name} ({formatINR(b.total_amount)})</p>
                <p className="muted small">{b.contact_name} · {b.venue}{b.city ? `, ${b.city}` : ""}{b.guests ? ` · ${b.guests} guests` : ""}</p>
                {b.notes && <p className="small pre">{b.notes}</p>}
              </div>
              <div className="stack-sm req-actions">
                <StatusForm id={b.id} status="confirmed" label="Accept" primary />
                <StatusForm id={b.id} status="rejected" label="Decline" reason="Reason (shown to the customer)" required />
              </div>
            </li>
          ))}
        </ul>
      )}

      <h2>Upcoming</h2>
      {upcoming.rows.length ? <BookingTable rows={upcoming.rows} hrefBase="/dashboard/photographer/bookings" show="customer" /> : <Empty>No confirmed bookings coming up.</Empty>}

      <h2>Recently completed</h2>
      {completed.rows.length ? <BookingTable rows={completed.rows} hrefBase="/dashboard/photographer/bookings" show="customer" /> : <Empty>Completed bookings will appear here.</Empty>}
    </>
  );
}
