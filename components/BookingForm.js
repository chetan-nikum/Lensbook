"use client";
import { useActionState, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Calendar, { addDays } from "./Calendar";
import { SubmitButton } from "./ui/ActionForm";
import { createClient } from "@/lib/supabase/client";
import { createBooking } from "@/lib/actions/bookings";
import { ADVANCE_PERCENT, CUSTOMER_METHODS } from "@/lib/constants";
import { formatINR, formatDateRange } from "@/lib/format";

export default function BookingForm({ photographers, eventTypes, initialPhotographer, initialPackages, initialPackage, customer }) {
  const [phId, setPhId] = useState(initialPhotographer);
  const [packages, setPackages] = useState(initialPackages);
  const [pkgId, setPkgId] = useState(initialPackage || initialPackages.find((p) => p.is_popular)?.id || initialPackages[0]?.id || "");
  const [date, setDate] = useState("");
  const [days, setDays] = useState(1);
  const [busy, setBusy] = useState([]);
  const [loadingDates, setLoadingDates] = useState(true);
  const [datesError, setDatesError] = useState("");
  const [payNow, setPayNow] = useState(false);
  const [state, formAction] = useActionState(createBooking, null);

  const ph = photographers.find((p) => p.id === phId);
  const pkg = packages.find((p) => p.id === pkgId);
  const advance = pkg ? Math.round((pkg.price * ADVANCE_PERCENT) / 100) : 0;
  const errors = state?.errors || {};

  const loadBusy = useCallback(async (id) => {
    setLoadingDates(true);
    setDatesError("");
    try {
      const res = await fetch(`/api/availability?photographer=${id}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setBusy(json.busy || []);
    } catch (e) {
      setDatesError(e.message || "Could not load available dates.");
    } finally {
      setLoadingDates(false);
    }
  }, []);

  useEffect(() => { if (phId) loadBusy(phId); }, [phId, loadBusy]);
  // After a booking conflict, refresh the calendar so the taken date shows.
  useEffect(() => { if (state?.conflict && phId) { loadBusy(phId); setDate(""); } }, [state, phId, loadBusy]);

  async function choosePhotographer(id) {
    setPhId(id);
    setDate("");
    const supabase = createClient();
    const { data } = await supabase.from("packages").select("*").eq("photographer_id", id).eq("is_active", true).order("sort").order("price");
    const list = data || [];
    setPackages(list);
    setPkgId(list.find((p) => p.is_popular)?.id || list[0]?.id || "");
  }

  // A multi-day booking must not run into a busy day.
  const spanClash = useMemo(() => {
    if (!date) return false;
    for (let i = 1; i < days; i++) if (busy.includes(addDays(date, i))) return true;
    return false;
  }, [date, days, busy]);

  if (state?.ok && state.booking) {
    const b = state.booking;
    return (
      <div className="confirm">
        <h2>Booking request sent</h2>
        <p>
          Your request to book <strong>{ph?.name}</strong> for <strong>{formatDateRange(b.event_date, b.end_date)}</strong> at {b.venue} is
          waiting for the photographer to accept. Your booking number is <strong>{b.ref}</strong>.
        </p>
        <p>
          {b.amount_paid > 0
            ? `A simulated advance of ${formatINR(b.amount_paid)} was recorded. No real money was charged.`
            : `The advance is ${formatINR(b.advance_amount)}. You can record it from your dashboard.`}
        </p>
        <div className="row">
          <Link href={`/dashboard/customer/bookings/${b.id}`} className="btn primary">View booking</Link>
          <Link href="/dashboard/customer" className="btn">Go to dashboard</Link>
        </div>
      </div>
    );
  }

  return (
    <form className="book" action={formAction} noValidate>
      <input type="hidden" name="photographer_id" value={phId || ""} />
      <input type="hidden" name="event_date" value={date} />
      <div className="book-main">
        <fieldset>
          <legend>1. Choose a photographer</legend>
          <div className="options">
            {photographers.map((p) => (
              <label key={p.id} className={`option ${phId === p.id ? "on" : ""}`}>
                <input type="radio" name="ph" checked={phId === p.id} onChange={() => choosePhotographer(p.id)} />
                <strong>{p.name}</strong>
                <span>{p.specialty || "Photographer"}</span>
                <small>{p.city}{p.is_demo ? " · demo" : ""}</small>
              </label>
            ))}
          </div>
          {ph && <Link className="textlink" href={`/photographers/${ph.slug}`} target="_blank">View {ph.name.split(" ")[0]}&rsquo;s profile</Link>}
          {errors.photographer && <p className="err">{errors.photographer}</p>}
        </fieldset>

        <fieldset>
          <legend>2. Choose a package</legend>
          {packages.length === 0 ? (
            <p className="muted">This photographer has no packages available.</p>
          ) : (
            <div className="options">
              {packages.map((p) => (
                <label key={p.id} className={`option ${pkgId === p.id ? "on" : ""}`}>
                  <input type="radio" name="package_id" value={p.id} checked={pkgId === p.id} onChange={() => setPkgId(p.id)} />
                  <strong>{p.name}</strong>
                  <span>{formatINR(p.price)}</span>
                  <small>{Number(p.hours)} hours, {p.edited_photos} photos</small>
                </label>
              ))}
            </div>
          )}
          {ph && <Link className="textlink" href={`/packages?photographer=${ph.slug}`}>Compare packages</Link>}
          {errors.package && <p className="err">{errors.package}</p>}
        </fieldset>

        <fieldset>
          <legend>3. Pick a date</legend>
          <div className="date-row">
            <Calendar value={date} onChange={setDate} busy={busy} span={days} loading={loadingDates} />
            <label className="days">Event length
              <select name="days" value={days} onChange={(e) => setDays(Number(e.target.value))}>
                {[1, 2, 3, 4, 5, 6, 7].map((n) => <option key={n} value={n}>{n} day{n > 1 ? "s" : ""}</option>)}
              </select>
            </label>
          </div>
          {datesError && <p className="err">{datesError} <button type="button" className="textlink" onClick={() => loadBusy(phId)}>Retry</button></p>}
          {spanClash && <p className="err">The photographer is not free for all {days} days from this date. Choose another start date or fewer days.</p>}
          {errors.date && <p className="err">{errors.date}</p>}
        </fieldset>

        <fieldset>
          <legend>4. Event details</legend>
          <div className="fields">
            <label>Your name
              <input name="contact_name" defaultValue={customer.name} autoComplete="name" required />
              {errors.contact_name && <span className="err">{errors.contact_name}</span>}
            </label>
            <label>Mobile number
              <input name="contact_phone" defaultValue={customer.phone} inputMode="tel" maxLength={20} autoComplete="tel" required />
              {errors.contact_phone && <span className="err">{errors.contact_phone}</span>}
            </label>
            <label>Event type
              <select name="event_type" defaultValue={ph?.specialty || eventTypes[0]}>
                {eventTypes.map((t) => <option key={t}>{t}</option>)}
              </select>
            </label>
            <label>Guests (approx.)
              <input name="guests" type="number" min={1} max={100000} inputMode="numeric" />
            </label>
            <label>Venue
              <input name="venue" required placeholder="e.g. Grand Palace banquet hall" />
              {errors.venue && <span className="err">{errors.venue}</span>}
            </label>
            <label>City
              <input name="city" defaultValue={customer.city} autoComplete="address-level2" />
            </label>
            <label className="wide">Notes for the photographer (optional)
              <textarea name="notes" rows={3} maxLength={2000} placeholder="Timings, must-have shots, dress code…" />
            </label>
          </div>
        </fieldset>
      </div>

      <aside className="summary" aria-label="Booking summary">
        <h2>Summary</h2>
        <dl>
          <dt>Photographer</dt><dd>{ph?.name || "—"}</dd>
          <dt>Package</dt><dd>{pkg?.name || "—"}</dd>
          <dt>Date</dt><dd>{date ? formatDateRange(date, addDays(date, days - 1)) : "Not picked"}</dd>
          <dt>Total</dt><dd>{pkg ? formatINR(pkg.price) : "—"}</dd>
          <dt>Advance ({ADVANCE_PERCENT}%)</dt><dd>{pkg ? formatINR(advance) : "—"}</dd>
        </dl>
        <label className="check">
          <input type="checkbox" name="pay_now" checked={payNow} onChange={(e) => setPayNow(e.target.checked)} />
          Simulate paying the advance now
        </label>
        {payNow && (
          <label>Payment method
            <select name="method" defaultValue="UPI">
              {CUSTOMER_METHODS.map((m) => <option key={m}>{m}</option>)}
            </select>
          </label>
        )}
        <SubmitButton className="btn primary full" pendingText="Sending request…" disabled={!pkg || !date || spanClash}>
          {payNow ? `Send request + simulate ${formatINR(advance)}` : "Send booking request"}
        </SubmitButton>
        {state && !state.ok && <p className="alert" role="alert">{state.error}</p>}
        <p className="muted small">No payment gateway is connected. Simulated payments are labelled as such and no money moves.</p>
      </aside>
    </form>
  );
}
