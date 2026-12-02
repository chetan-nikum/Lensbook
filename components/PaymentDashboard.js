"use client";
import { useState } from "react";
import Link from "next/link";
import { StatusBadge, PaymentBadge } from "./ui/StatusBadge";
import { PaymentForm } from "./booking/BookingForms";
import { formatINR, formatDateRange, formatDateTime, balanceOf } from "@/lib/format";
import { REFUND_LABEL } from "@/lib/constants";

// The original payment ledger, now backed by Supabase records.
export default function PaymentDashboard({ bookings, payments }) {
  const [selectedId, setSelectedId] = useState(null);
  const active = bookings.filter((b) => ["pending", "confirmed", "completed"].includes(b.status));
  const received = payments.filter((p) => p.kind !== "refund").reduce((s, p) => s + p.amount, 0);
  const refunded = payments.filter((p) => p.kind === "refund").reduce((s, p) => s + p.amount, 0);
  const due = active.reduce((s, b) => s + balanceOf(b), 0);
  const selected = bookings.find((b) => b.id === selectedId) || null;
  const history = selected ? payments.filter((p) => p.booking_id === selected.id) : [];

  if (bookings.length === 0) {
    return <p className="empty">No bookings yet. <Link className="textlink" href="/book">Book your first photographer.</Link></p>;
  }

  return (
    <>
      <div className="stats">
        <div><span className="stat-n">{formatINR(received)}</span><span className="muted">Paid so far</span></div>
        <div><span className="stat-n due">{formatINR(due)}</span><span className="muted">Still due</span></div>
        {refunded > 0 && <div><span className="stat-n">{formatINR(refunded)}</span><span className="muted">Refunded</span></div>}
        <div><span className="stat-n">{bookings.length}</span><span className="muted">Bookings</span></div>
      </div>

      <div className="split">
        <div className="table-wrap">
          <table className="ledger cards-on-mobile">
            <thead>
              <tr><th>Booking</th><th>Date</th><th>Photographer</th><th>Total</th><th>Paid</th><th>Status</th></tr>
            </thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b.id} className={selectedId === b.id ? "sel" : ""}>
                  <td data-label="Booking">
                    <button className="rowbtn" onClick={() => setSelectedId(b.id)} aria-pressed={selectedId === b.id}>{b.ref}</button>
                    <small>{b.event_type}</small>
                  </td>
                  <td data-label="Date">{formatDateRange(b.event_date, b.end_date)}</td>
                  <td data-label="Photographer">{b.photographer?.display_name}<small>{b.package_name}</small></td>
                  <td data-label="Total">{formatINR(b.total_amount)}</td>
                  <td data-label="Paid">{formatINR(b.amount_paid - b.amount_refunded)}</td>
                  <td data-label="Status"><StatusBadge status={b.status} /><small><PaymentBadge booking={b} /></small></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <aside className="detail" aria-live="polite">
          {!selected ? (
            <p className="muted">Select a booking to see its payment history or record a payment.</p>
          ) : (
            <>
              <h2>{selected.ref}</h2>
              <p>{selected.contact_name} · {selected.contact_phone}<br />{selected.venue}</p>
              <dl>
                <dt>Total</dt><dd>{formatINR(selected.total_amount)}</dd>
                <dt>Paid</dt><dd>{formatINR(selected.amount_paid)}</dd>
                {selected.amount_refunded > 0 && (<><dt>Refunded</dt><dd>{formatINR(selected.amount_refunded)}</dd></>)}
                <dt>Balance</dt><dd>{formatINR(balanceOf(selected))}</dd>
              </dl>
              {selected.refund_status !== "none" && <p className="status refund">{REFUND_LABEL[selected.refund_status]}</p>}
              <h3>Payment history</h3>
              {history.length === 0 ? (
                <p className="muted">No payments yet.</p>
              ) : (
                <ul className="history">
                  {history.map((p) => (
                    <li key={p.id}>
                      <span>{p.kind[0].toUpperCase() + p.kind.slice(1)} · {p.method}
                        <span className={`src src-${p.source}`}>{p.source === "simulated" ? "Simulated" : "Recorded manually"}</span>
                        <small>{formatDateTime(p.created_at)}</small></span>
                      <strong className={p.kind === "refund" ? "neg" : ""}>{p.kind === "refund" ? "−" : ""}{formatINR(p.amount)}</strong>
                    </li>
                  ))}
                </ul>
              )}
              {["pending", "confirmed", "completed"].includes(selected.status) && balanceOf(selected) > 0 && (
                <PaymentForm key={selected.id + selected.amount_paid} booking={selected} mode="customer" />
              )}
              <Link className="btn full" href={`/dashboard/customer/bookings/${selected.id}`}>Open booking</Link>
            </>
          )}
        </aside>
      </div>
    </>
  );
}
