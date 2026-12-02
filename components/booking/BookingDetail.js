import Link from "next/link";
import { StatusBadge, PaymentBadge } from "@/components/ui/StatusBadge";
import { formatINR, formatDate, formatDateRange, formatDateTime, balanceOf, todayKey } from "@/lib/format";
import { REFUND_LABEL } from "@/lib/constants";
import { StatusForm, PaymentForm, ModifyForm, ReviewForm, ReportForm } from "./BookingForms";
import Stars from "@/components/ui/Stars";

// One booking, seen by its customer, its photographer or an admin.
// Only the actions that viewer is allowed to take are shown; the database
// re-checks every one of them.
export default function BookingDetail({ data, viewer, packages = [], history = [] }) {
  const { booking: b, payments, review } = data;
  const today = todayKey();
  const tomorrow = todayKey(1);
  const balance = balanceOf(b);
  const refundable = b.amount_paid - b.amount_refunded;
  const open = b.status === "pending" || b.status === "confirmed";
  const payable = ["pending", "confirmed", "completed"].includes(b.status) && balance > 0;
  const backHref = viewer === "admin" ? "/admin/bookings" : viewer === "photographer" ? "/dashboard/photographer/bookings" : "/dashboard/customer";

  return (
    <div className="booking-detail">
      <p><Link className="textlink" href={backHref}>&larr; All bookings</Link></p>
      <div className="head-row">
        <div>
          <h1 className="h1">{b.ref}</h1>
          <p className="muted">Requested {formatDateTime(b.created_at)}</p>
        </div>
        <div className="row"><StatusBadge status={b.status} /><PaymentBadge booking={b} /></div>
      </div>
      {b.status_reason && (
        <p className="note"><strong>{b.status === "rejected" ? "Reason for declining" : b.status === "cancelled" ? "Cancellation note" : "Note"}:</strong> {b.status_reason}</p>
      )}

      <div className="split">
        <div className="stack">
          <div className="panel">
            <h2>Event</h2>
            <dl className="details">
              <dt>Date</dt><dd>{formatDateRange(b.event_date, b.end_date)}</dd>
              <dt>Event type</dt><dd>{b.event_type}</dd>
              <dt>Venue</dt><dd>{b.venue}{b.city ? `, ${b.city}` : ""}</dd>
              {b.guests && (<><dt>Guests</dt><dd>{b.guests}</dd></>)}
              <dt>Package</dt><dd>{b.package_name}</dd>
              {b.notes && (<><dt>Notes</dt><dd className="pre">{b.notes}</dd></>)}
            </dl>
          </div>

          <div className="panel">
            {viewer === "customer" ? (
              <>
                <h2>Photographer</h2>
                <p>
                  <Link className="textlink" href={`/photographers/${b.photographer?.slug}`}>{b.photographer?.display_name}</Link>
                  {b.photographer?.city ? ` · ${b.photographer.city}` : ""}
                  {b.photographer?.is_demo && <span className="demo-tag">Demo profile</span>}
                </p>
                {b.photographer?.is_demo && <p className="muted small">Demo profiles are not linked to a real photographer, so nobody will respond to this request unless an admin connects the profile to an account.</p>}
              </>
            ) : (
              <>
                <h2>Customer</h2>
                <dl className="details">
                  <dt>Contact</dt><dd>{b.contact_name}</dd>
                  <dt>Phone</dt><dd><a className="textlink" href={`tel:${b.contact_phone}`}>{b.contact_phone}</a></dd>
                  {b.customer?.email && (<><dt>Email</dt><dd><a className="textlink" href={`mailto:${b.customer.email}`}>{b.customer.email}</a></dd></>)}
                  {viewer === "admin" && (<><dt>Photographer</dt><dd><Link className="textlink" href={`/photographers/${b.photographer?.slug}`}>{b.photographer?.display_name}</Link></dd></>)}
                </dl>
              </>
            )}
          </div>

          {review && (
            <div className="panel">
              <h2>Review</h2>
              <Stars value={review.rating} small />
              {review.comment && <p>{review.comment}</p>}
              <small className="muted">{formatDate(review.created_at)}{review.is_hidden ? " · hidden by admin" : ""}</small>
            </div>
          )}

          {viewer === "admin" && history.length > 0 && (
            <div className="panel">
              <h2>History</h2>
              <ul className="timeline">
                {history.map((h) => (
                  <li key={h.id}><strong>{h.action.replace(".", " · ").replace("_", " ")}</strong> <span className="muted small">{formatDateTime(h.created_at)}</span>
                    <small>{Object.entries(h.details || {}).filter(([k]) => !["ref", "payment_id", "photographer_id"].includes(k)).map(([k, v]) => `${k}: ${typeof v === "object" ? JSON.stringify(v) : v}`).join(" · ")}</small>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <aside className="detail stack">
          <h2>Payments</h2>
          <dl>
            <dt>Total</dt><dd>{formatINR(b.total_amount)}</dd>
            <dt>Advance (30%)</dt><dd>{formatINR(b.advance_amount)}</dd>
            <dt>Paid</dt><dd>{formatINR(b.amount_paid)}</dd>
            {b.amount_refunded > 0 && (<><dt>Refunded</dt><dd>{formatINR(b.amount_refunded)}</dd></>)}
            <dt>Balance</dt><dd>{formatINR(balance)}</dd>
          </dl>
          {b.refund_status !== "none" && <p className={`status refund`}>{REFUND_LABEL[b.refund_status]}</p>}

          <h3>Payment history</h3>
          {payments.length === 0 ? (
            <p className="muted">No payments yet.</p>
          ) : (
            <ul className="history">
              {payments.map((p) => (
                <li key={p.id}>
                  <span>
                    {p.kind[0].toUpperCase() + p.kind.slice(1)} · {p.method}
                    <span className={`src src-${p.source}`}>{p.source === "simulated" ? "Simulated" : "Recorded manually"}</span>
                    <small>{formatDateTime(p.created_at)}{p.note ? ` · ${p.note}` : ""}</small>
                  </span>
                  <strong className={p.kind === "refund" ? "neg" : ""}>{p.kind === "refund" ? "−" : ""}{formatINR(p.amount)}</strong>
                </li>
              ))}
            </ul>
          )}

          {payable && viewer === "customer" && <PaymentForm booking={b} mode="customer" />}
          {payable && viewer !== "customer" && <PaymentForm booking={b} mode="manual" />}
          {viewer !== "customer" && refundable > 0 && <PaymentForm booking={b} mode="refund" max={refundable} />}

          <h3>Actions</h3>
          <div className="stack-sm">
            {viewer === "photographer" || viewer === "admin" ? (
              <>
                {b.status === "pending" && <StatusForm id={b.id} status="confirmed" label="Accept booking" primary />}
                {b.status === "pending" && <StatusForm id={b.id} status="rejected" label="Decline" reason="Reason for declining (shown to the customer)" required />}
                {b.status === "confirmed" && b.end_date <= today && <StatusForm id={b.id} status="completed" label="Mark as completed" primary />}
                {b.status === "confirmed" && b.end_date > today && <p className="muted small">You can mark this booking completed after {formatDate(b.end_date)}.</p>}
                {(b.status === "confirmed" || (viewer === "admin" && b.status === "pending")) && <StatusForm id={b.id} status="cancelled" label="Cancel booking" reason="Reason (shown to the customer)" danger />}
              </>
            ) : (
              <>
                {open && b.event_date > tomorrow && <ModifyForm booking={b} packages={packages} />}
                {(b.status === "pending" || (b.status === "confirmed" && b.event_date > today)) && (
                  <StatusForm id={b.id} status="cancelled" label="Cancel booking" reason="Why are you cancelling? (optional)" danger
                    hint={b.amount_paid > 0 ? "Any amount you paid will be marked as refund pending for the photographer to settle." : null} />
                )}
                {b.status === "completed" && !review && <ReviewForm id={b.id} />}
              </>
            )}
            {viewer !== "admin" && <ReportForm id={b.id} />}
            {!open && b.status !== "completed" && <p className="muted small">This booking is closed.</p>}
          </div>
        </aside>
      </div>
    </div>
  );
}
