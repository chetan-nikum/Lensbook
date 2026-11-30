"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import Calendar from "./Calendar";
import { useBookings } from "@/lib/store";
import { ADVANCE_PERCENT, BLOCKED, EVENT_TYPES, PACKAGES, PHOTOGRAPHERS, formatINR } from "@/lib/data";

export default function BookingForm({ initialPackage, initialPhotographer }) {
  const { bookings, addBooking } = useBookings();
  const [pkgId, setPkgId] = useState(PACKAGES.some((p) => p.id === initialPackage) ? initialPackage : "standard");
  const [phId, setPhId] = useState(PHOTOGRAPHERS.some((p) => p.id === initialPhotographer) ? initialPhotographer : "p1");
  const [date, setDate] = useState("");
  const [form, setForm] = useState({ name: "", phone: "", eventType: "Wedding", venue: "", notes: "" });
  const [payNow, setPayNow] = useState(true);
  const [method, setMethod] = useState("UPI");
  const [errors, setErrors] = useState({});
  const [done, setDone] = useState(null);

  const pkg = PACKAGES.find((p) => p.id === pkgId);
  const ph = PHOTOGRAPHERS.find((p) => p.id === phId);
  const advance = Math.round((pkg.price * ADVANCE_PERCENT) / 100);

  const busy = useMemo(
    () => [...(BLOCKED[phId] || []), ...bookings.filter((b) => b.photographerId === phId).map((b) => b.date)],
    [phId, bookings]
  );

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const choosePhotographer = (id) => {
    setPhId(id);
    setDate("");
    const sp = PHOTOGRAPHERS.find((p) => p.id === id).specialty;
    setForm((f) => ({ ...f, eventType: sp }));
  };

  const submit = (e) => {
    e.preventDefault();
    const err = {};
    if (!form.name.trim()) err.name = "Enter your name.";
    if (!/^[6-9]\d{9}$/.test(form.phone.trim())) err.phone = "Enter a 10-digit mobile number.";
    if (!form.venue.trim()) err.venue = "Enter the event venue.";
    if (!date) err.date = "Pick a date on the calendar.";
    setErrors(err);
    if (Object.keys(err).length) return;

    const id = "BK-" + (1000 + Math.floor(Math.random() * 9000));
    const today = new Date().toISOString().slice(0, 10);
    const booking = {
      id, ...form, name: form.name.trim(), venue: form.venue.trim(), date,
      photographerId: phId, packageId: pkgId, total: pkg.price,
      payments: payNow ? [{ id: "pay-" + Date.now(), label: "Advance", amount: advance, method, date: today }] : [],
    };
    addBooking(booking);
    setDone(booking);
  };

  if (done) {
    return (
      <div className="confirm">
        <h2>Booking confirmed</h2>
        <p>
          {ph.name} is booked for <strong>{done.date}</strong> in {done.venue}. Your booking number is <strong>{done.id}</strong>.
        </p>
        <p>{done.payments.length ? `Advance of ${formatINR(advance)} received.` : `Pay the ${formatINR(advance)} advance from the dashboard to hold your date.`}</p>
        <div className="row">
          <Link href="/dashboard" className="btn primary">Open payment dashboard</Link>
          <button className="btn" onClick={() => { setDone(null); setDate(""); }}>Make another booking</button>
        </div>
      </div>
    );
  }

  return (
    <form className="book" onSubmit={submit} noValidate>
      <div className="book-main">
        <fieldset>
          <legend>1. Choose a package</legend>
          <div className="options">
            {PACKAGES.map((p) => (
              <label key={p.id} className={`option ${pkgId === p.id ? "on" : ""}`}>
                <input type="radio" name="pkg" checked={pkgId === p.id} onChange={() => setPkgId(p.id)} />
                <strong>{p.name}</strong>
                <span>{formatINR(p.price)}</span>
                <small>{p.features.hours}, {p.features.edited}</small>
              </label>
            ))}
          </div>
          <Link className="textlink" href="/packages">Compare packages</Link>
        </fieldset>

        <fieldset>
          <legend>2. Choose a photographer</legend>
          <div className="options">
            {PHOTOGRAPHERS.map((p) => (
              <label key={p.id} className={`option ${phId === p.id ? "on" : ""}`}>
                <input type="radio" name="ph" checked={phId === p.id} onChange={() => choosePhotographer(p.id)} />
                <strong>{p.name}</strong>
                <span>{p.specialty}</span>
                <small>{p.city}</small>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend>3. Pick a date</legend>
          <Calendar value={date} onChange={setDate} busy={busy} />
          {errors.date && <p className="err">{errors.date}</p>}
        </fieldset>

        <fieldset>
          <legend>4. Your details</legend>
          <div className="fields">
            <label>Full name
              <input value={form.name} onChange={set("name")} autoComplete="name" />
              {errors.name && <span className="err">{errors.name}</span>}
            </label>
            <label>Mobile number
              <input value={form.phone} onChange={set("phone")} inputMode="numeric" maxLength={10} autoComplete="tel" />
              {errors.phone && <span className="err">{errors.phone}</span>}
            </label>
            <label>Event type
              <select value={form.eventType} onChange={set("eventType")}>
                {EVENT_TYPES.map((t) => <option key={t}>{t}</option>)}
              </select>
            </label>
            <label>Venue
              <input value={form.venue} onChange={set("venue")} />
              {errors.venue && <span className="err">{errors.venue}</span>}
            </label>
            <label className="wide">Notes for the photographer (optional)
              <textarea rows={3} value={form.notes} onChange={set("notes")} />
            </label>
          </div>
        </fieldset>
      </div>

      <aside className="summary" aria-label="Booking summary">
        <h2>Summary</h2>
        <dl>
          <dt>Package</dt><dd>{pkg.name}</dd>
          <dt>Photographer</dt><dd>{ph.name}</dd>
          <dt>Date</dt><dd>{date || "Not picked"}</dd>
          <dt>Total</dt><dd>{formatINR(pkg.price)}</dd>
          <dt>Advance ({ADVANCE_PERCENT}%)</dt><dd>{formatINR(advance)}</dd>
        </dl>
        <label className="check">
          <input type="checkbox" checked={payNow} onChange={(e) => setPayNow(e.target.checked)} />
          Pay the advance now
        </label>
        {payNow && (
          <label>Payment method
            <select value={method} onChange={(e) => setMethod(e.target.value)}>
              <option>UPI</option><option>Card</option><option>Net banking</option>
            </select>
          </label>
        )}
        <button className="btn primary full" type="submit">
          {payNow ? `Pay ${formatINR(advance)} and book` : "Book without paying"}
        </button>
        <p className="muted small">Payments here are simulated. No real money moves.</p>
      </aside>
    </form>
  );
}
