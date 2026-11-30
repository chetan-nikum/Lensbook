"use client";
import { useState } from "react";

const pad = (n) => String(n).padStart(2, "0");
export const toKey = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

export default function Calendar({ value, onChange, busy = [] }) {
  const today = new Date();
  const todayKey = toKey(today.getFullYear(), today.getMonth(), today.getDate());
  const [view, setView] = useState({ y: today.getFullYear(), m: today.getMonth() });

  const first = new Date(view.y, view.m, 1).getDay();
  const count = new Date(view.y, view.m + 1, 0).getDate();
  const cells = [...Array(first).fill(null), ...Array.from({ length: count }, (_, i) => i + 1)];

  const move = (delta) => {
    const d = new Date(view.y, view.m + delta, 1);
    setView({ y: d.getFullYear(), m: d.getMonth() });
  };
  const atStart = view.y === today.getFullYear() && view.m === today.getMonth();

  return (
    <div className="cal">
      <div className="cal-head">
        <button type="button" className="btn small" onClick={() => move(-1)} disabled={atStart} aria-label="Previous month">Prev</button>
        <strong>{MONTHS[view.m]} {view.y}</strong>
        <button type="button" className="btn small" onClick={() => move(1)} aria-label="Next month">Next</button>
      </div>
      <div className="cal-grid">
        {DAYS.map((d) => <span key={d} className="cal-dow">{d}</span>)}
        {cells.map((d, i) => {
          if (!d) return <span key={`e${i}`} />;
          const key = toKey(view.y, view.m, d);
          const past = key < todayKey;
          const taken = busy.includes(key);
          const selected = value === key;
          return (
            <button
              type="button"
              key={key}
              disabled={past || taken}
              className={`cal-day ${selected ? "sel" : ""} ${taken ? "taken" : ""}`}
              onClick={() => onChange(key)}
              aria-pressed={selected}
              aria-label={`${d} ${MONTHS[view.m]}${taken ? ", unavailable" : ""}`}
            >
              {d}
            </button>
          );
        })}
      </div>
      <p className="cal-legend muted"><span className="dot sel" /> Selected <span className="dot taken" /> Unavailable</p>
    </div>
  );
}
