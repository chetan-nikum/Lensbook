"use client";
import { useState } from "react";
import ActionForm, { SubmitButton, ConfirmSubmit } from "@/components/ui/ActionForm";
import { setBookingStatus, recordPayment, modifyBooking, submitReview, fileReport } from "@/lib/actions/bookings";
import { CUSTOMER_METHODS, MANUAL_METHODS } from "@/lib/constants";
import { formatINR, balanceOf, todayKey } from "@/lib/format";

export function StatusForm({ id, status, label, reason, required, primary, danger, hint }) {
  const [open, setOpen] = useState(false);
  if (reason && !open) {
    return (
      <button type="button" className={`btn full ${danger ? "danger" : ""}`} onClick={() => setOpen(true)}>{label}</button>
    );
  }
  return (
    <ActionForm action={setBookingStatus} className="stack-sm boxed">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={status} />
      {reason && (
        <label>{reason}
          <textarea name="reason" rows={2} maxLength={500} required={required} />
        </label>
      )}
      {hint && <p className="muted small">{hint}</p>}
      {danger ? <ConfirmSubmit className="btn danger full">{label}</ConfirmSubmit> : <SubmitButton className={`btn full ${primary ? "primary" : ""}`} pendingText="Updating…">{label}</SubmitButton>}
      {reason && <button type="button" className="textlink small" onClick={() => setOpen(false)}>Never mind</button>}
    </ActionForm>
  );
}

export function PaymentForm({ booking, mode, max }) {
  const balance = balanceOf(booking);
  const noneYet = booking.amount_paid === 0;
  const [kind, setKind] = useState(mode === "refund" ? "refund" : noneYet ? "advance" : "balance");
  const suggested = kind === "advance" ? Math.min(booking.advance_amount, balance) : kind === "balance" ? balance : kind === "refund" ? max : "";
  const methods = mode === "customer" ? CUSTOMER_METHODS : MANUAL_METHODS;
  const title = mode === "refund" ? "Record a refund" : mode === "customer" ? "Simulate a payment" : "Record a payment received";

  return (
    <details className="boxed" open={mode === "customer" && noneYet}>
      <summary>{title}</summary>
      <ActionForm action={recordPayment} className="stack-sm" key={kind}>
        <input type="hidden" name="id" value={booking.id} />
        {mode !== "refund" ? (
          <label>Type
            <select name="kind" value={kind} onChange={(e) => setKind(e.target.value)}>
              {noneYet && <option value="advance">Advance ({formatINR(Math.min(booking.advance_amount, balance))})</option>}
              <option value="partial">Partial payment</option>
              <option value="balance">Full balance ({formatINR(balance)})</option>
            </select>
          </label>
        ) : (
          <input type="hidden" name="kind" value="refund" />
        )}
        <label>Amount (₹)
          <input name="amount" type="number" min={1} max={mode === "refund" ? max : balance} defaultValue={suggested} readOnly={kind === "balance" || kind === "advance"} inputMode="numeric" required />
        </label>
        <label>Method
          <select name="method" defaultValue={methods[0]}>{methods.map((m) => <option key={m}>{m}</option>)}</select>
        </label>
        {mode !== "customer" && (
          <label>Note (optional)
            <input name="note" maxLength={300} placeholder={mode === "refund" ? "e.g. UPI ref 4412…" : "e.g. Cash at studio"} />
          </label>
        )}
        <p className="muted small">
          {mode === "customer"
            ? "Simulation only. No payment gateway is connected and no money moves. The record is labelled “Simulated”."
            : "Use this after money has actually changed hands offline. The record is labelled “Recorded manually”."}
        </p>
        <SubmitButton className="btn primary full" pendingText="Recording…">
          {mode === "refund" ? "Record refund" : mode === "customer" ? "Record simulated payment" : "Record payment"}
        </SubmitButton>
      </ActionForm>
    </details>
  );
}

export function ModifyForm({ booking, packages }) {
  const days = (Date.parse(booking.end_date) - Date.parse(booking.event_date)) / 86400000 + 1;
  return (
    <details className="boxed">
      <summary>Change date or details</summary>
      <ActionForm action={modifyBooking} className="stack-sm">
        <input type="hidden" name="id" value={booking.id} />
        <label>Event date
          <input type="date" name="event_date" defaultValue={booking.event_date} min={todayKey(1)} required />
        </label>
        <label>Event length
          <select name="days" defaultValue={days}>{[1, 2, 3, 4, 5, 6, 7].map((n) => <option key={n} value={n}>{n} day{n > 1 ? "s" : ""}</option>)}</select>
        </label>
        {packages.length > 0 && (
          <label>Package
            <select name="package_id" defaultValue={booking.package_id || ""}>
              {!booking.package_id && <option value="">{booking.package_name} (no longer offered)</option>}
              {packages.map((p) => <option key={p.id} value={p.id}>{p.name} · {formatINR(p.price)}</option>)}
            </select>
          </label>
        )}
        <label>Venue<input name="venue" defaultValue={booking.venue} required /></label>
        <label>City<input name="city" defaultValue={booking.city || ""} /></label>
        <label>Guests<input name="guests" type="number" min={1} defaultValue={booking.guests || ""} /></label>
        <label>Notes<textarea name="notes" rows={2} defaultValue={booking.notes || ""} maxLength={2000} /></label>
        {booking.status === "confirmed" && <p className="muted small">Changing the date or package sends the booking back to the photographer for approval.</p>}
        <SubmitButton className="btn full" pendingText="Saving…">Save changes</SubmitButton>
      </ActionForm>
    </details>
  );
}

export function ReviewForm({ id }) {
  return (
    <details className="boxed" open>
      <summary>Rate your photographer</summary>
      <ActionForm action={submitReview} className="stack-sm">
        <input type="hidden" name="id" value={id} />
        <fieldset className="rating">
          <legend className="label">Rating</legend>
          {[5, 4, 3, 2, 1].map((n) => (
            <label key={n}><input type="radio" name="rating" value={n} required /> {"★".repeat(n)}<span className="sr-only"> {n} stars</span></label>
          ))}
        </fieldset>
        <label>Comment (optional)<textarea name="comment" rows={3} maxLength={1500} /></label>
        <SubmitButton className="btn primary full" pendingText="Posting…">Post review</SubmitButton>
      </ActionForm>
    </details>
  );
}

export function ReportForm({ id }) {
  return (
    <details className="boxed">
      <summary>Report a problem</summary>
      <ActionForm action={fileReport} className="stack-sm" resetOnSuccess>
        <input type="hidden" name="id" value={id} />
        <label>What went wrong?<textarea name="reason" rows={3} minLength={10} maxLength={1500} required /></label>
        <SubmitButton className="btn full" pendingText="Sending…">Send to Lensbook admins</SubmitButton>
      </ActionForm>
    </details>
  );
}
