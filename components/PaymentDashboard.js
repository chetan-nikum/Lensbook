"use client";
import { useState } from "react";
import { useBookings, paidOf, statusOf } from "@/lib/store";
import { ADVANCE_PERCENT, PACKAGES, PHOTOGRAPHERS, formatINR } from "@/lib/data";

export default function PaymentDashboard() {
  const { bookings, ready, addPayment, removeBooking, reset } = useBookings();
  const [selectedId, setSelectedId] = useState(null);
  const [method, setMethod] = useState("UPI");
  const [toast, setToast] = useState("");

  if (!ready) return <p className="muted">Loading bookings…</p>;

  const total = bookings.reduce((s, b) => s + b.total, 0);
  const received = bookings.reduce((s, b) => s + paidOf(b), 0);
  const due = total - received;
  const selected = bookings.find((b) => b.id === selectedId) || null;

  const phName = (id) => PHOTOGRAPHERS.find((p) => p.id === id)?.name ?? "Unknown";
  const pkgName = (id) => PACKAGES.find((p) => p.id === id)?.name ?? "";

  const pay = (b, label, amount) => {
    addPayment(b.id, { id: "pay-" + Date.now(), label, amount, method, date: new Date().toISOString().slice(0, 10) });
    setToast(`${label} of ${formatINR(amount)} received for ${b.id}.`);
  };

  return (
    <>
      <div className="stats">
        <div><span className="stat-n">{formatINR(received)}</span><span className="muted">Received</span></div>
        <div><span className="stat-n due">{formatINR(due)}</span><span className="muted">Still due</span></div>
        <div><span className="stat-n">{bookings.length}</span><span className="muted">Bookings</span></div>
      </div>

      {toast && <p className="toast" role="status">{toast}</p>}

      {bookings.length === 0 ? (
        <p className="empty">No bookings yet. <a className="textlink" href="/book">Book your first photographer.</a></p>
      ) : (
        <div className="split">
          <div className="table-wrap">
            <table className="ledger">
              <thead>
                <tr><th>Booking</th><th>Date</th><th>Photographer</th><th>Total</th><th>Paid</th><th>Status</th></tr>
              </thead>
              <tbody>
                {[...bookings].sort((a, b) => a.date.localeCompare(b.date)).map((b) => {
                  const st = statusOf(b);
                  return (
                    <tr key={b.id} className={selectedId === b.id ? "sel" : ""}>
                      <td>
                        <button className="rowbtn" onClick={() => { setSelectedId(b.id); setToast(""); }} aria-pressed={selectedId === b.id}>
                          {b.id}<small>{b.name}</small>
                        </button>
                      </td>
                      <td>{b.date}</td>
                      <td>{phName(b.photographerId)}<small>{pkgName(b.packageId)} · {b.eventType}</small></td>
                      <td>{formatINR(b.total)}</td>
                      <td>{formatINR(paidOf(b))}</td>
                      <td><span className={`status ${st.key}`}>{st.label}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <aside className="detail" aria-live="polite">
            {!selected ? (
              <p className="muted">Select a booking to see its payments or settle it.</p>
            ) : (
              <>
                <h2>{selected.id}</h2>
                <p>{selected.name} · {selected.phone}<br />{selected.venue}</p>
                <dl>
                  <dt>Total</dt><dd>{formatINR(selected.total)}</dd>
                  <dt>Paid</dt><dd>{formatINR(paidOf(selected))}</dd>
                  <dt>Balance</dt><dd>{formatINR(selected.total - paidOf(selected))}</dd>
                </dl>

                <h3>Payment history</h3>
                {selected.payments.length === 0 ? (
                  <p className="muted">No payments yet.</p>
                ) : (
                  <ul className="history">
                    {selected.payments.map((p) => (
                      <li key={p.id}><span>{p.label} · {p.method}<small>{p.date}</small></span><strong>{formatINR(p.amount)}</strong></li>
                    ))}
                  </ul>
                )}

                {paidOf(selected) < selected.total && (
                  <>
                    <label>Payment method
                      <select value={method} onChange={(e) => setMethod(e.target.value)}>
                        <option>UPI</option><option>Card</option><option>Net banking</option>
                      </select>
                    </label>
                    {paidOf(selected) === 0 ? (
                      <button className="btn primary full" onClick={() => pay(selected, "Advance", Math.round((selected.total * ADVANCE_PERCENT) / 100))}>
                        Pay advance {formatINR(Math.round((selected.total * ADVANCE_PERCENT) / 100))}
                      </button>
                    ) : null}
                    <button className={`btn full ${paidOf(selected) > 0 ? "primary" : ""}`} onClick={() => pay(selected, "Balance", selected.total - paidOf(selected))}>
                      Pay full balance {formatINR(selected.total - paidOf(selected))}
                    </button>
                  </>
                )}
                <button className="btn danger full" onClick={() => { removeBooking(selected.id); setSelectedId(null); }}>Cancel booking</button>
              </>
            )}
          </aside>
        </div>
      )}
      <p><button className="textlink" onClick={() => { reset(); setSelectedId(null); setToast("Sample data restored."); }}>Restore sample data</button></p>
    </>
  );
}
