"use client";
import { useState, useTransition } from "react";
import Calendar from "./Calendar";
import { toggleUnavailable } from "@/lib/actions/photographer";
import { formatDate } from "@/lib/format";

export default function AvailabilityManager({ blocked, booked }) {
  const [days, setDays] = useState(blocked);
  const [msg, setMsg] = useState(null);
  const [note, setNote] = useState("");
  const [pending, start] = useTransition();

  function toggle(day) {
    setMsg(null);
    start(async () => {
      const res = await toggleUnavailable(day, note);
      if (!res.ok) return setMsg({ ok: false, text: res.error });
      setDays((d) => (res.blocked ? [...d, { day, note: note || null }].sort((a, b) => a.day.localeCompare(b.day)) : d.filter((x) => x.day !== day)));
      setMsg({ ok: true, text: `${formatDate(day)}: ${res.message}` });
    });
  }

  return (
    <div className="split">
      <div className="stack">
        <Calendar mode="manage" value="" onChange={toggle} busy={booked} blocked={days.map((d) => d.day)} minOffset={0} loading={pending} />
        <label>Note for new blocked dates (only you see it)
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={140} placeholder="e.g. Family wedding" />
        </label>
        {msg && <p className={msg.ok ? "toast" : "alert"} role="status">{msg.text}</p>}
      </div>
      <aside className="detail">
        <h2>Blocked dates</h2>
        {days.length === 0 ? <p className="muted">None. All future dates are open.</p> : (
          <ul className="history">
            {days.map((d) => (
              <li key={d.day}>
                <span>{formatDate(d.day)}{d.note && <small>{d.note}</small>}</span>
                <button className="textlink small" onClick={() => toggle(d.day)} disabled={pending}>Unblock</button>
              </li>
            ))}
          </ul>
        )}
      </aside>
    </div>
  );
}
