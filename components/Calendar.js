"use client";
import { useState } from "react";

const pad = (n) => String(n).padStart(2, "0");
export const toKey = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
export const addDays = (key, n) => {
  const [y, m, d] = key.split("-").map(Number);
  const dt = new Date(y, m - 1, d + n);
  return toKey(dt.getFullYear(), dt.getMonth(), dt.getDate());
};
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

// Month calendar. `busy` = dates that cannot be picked, `blocked` = dates shown
// as manually blocked (availability manager), `span` = days highlighted after the pick.
export default function Calendar({ value, onChange, busy = [], blocked = [], span = 1, minOffset = 1, mode = "pick", loading = false }) {
  const today = new Date();
  const todayKey = toKey(today.getFullYear(), today.getMonth(), today.getDate());
  const minKey = addDays(todayKey, minOffset);
  const [view, setView] = useState({ y: today.getFullYear(), m: today.getMonth() });

  const first = new Date(view.y, view.m, 1).getDay();
  const count = new Date(view.y, view.m + 1, 0).getDate();
  const cells = [...Array(first).fill(null), ...Array.from({ length: count }, (_, i) => i + 1)];
  const busySet = new Set(busy);
  const blockedSet = new Set(blocked);
  const rangeEnd = value ? addDays(value, span - 1) : null;

  const move = (delta) => {
    const d = new Date(view.y, view.m + delta, 1);
    setView({ y: d.getFullYear(), m: d.getMonth() });
  };
  const atStart = view.y === today.getFullYear() && view.m === today.getMonth();

  return (
    <div className={`cal ${loading ? "loading" : ""}`}>
      <div className="cal-head">
        <button type="button" className="btn small" onClick={() => move(-1)} disabled={atStart} aria-label="Previous month">Prev</button>
        <strong aria-live="polite">{MONTHS[view.m]} {view.y}</strong>
        <button type="button" className="btn small" onClick={() => move(1)} aria-label="Next month">Next</button>
      </div>
      <div className="cal-grid">
        {DAYS.map((d) => <span key={d} className="cal-dow">{d}</span>)}
        {cells.map((d, i) => {
          if (!d) return <span key={`e${i}`} />;
          const key = toKey(view.y, view.m, d);
          const past = key < minKey;
          const isBlocked = blockedSet.has(key);
          const taken = busySet.has(key);
          const selected = value === key;
          const inRange = value && key > value && key <= rangeEnd;
          const disabled = mode === "pick" ? past || taken || isBlocked : past || taken;
          return (
            <button
              type="button"
              key={key}
              disabled={disabled}
              className={`cal-day ${selected ? "sel" : ""} ${inRange ? "range" : ""} ${taken ? "taken" : ""} ${isBlocked ? "blocked" : ""}`}
              onClick={() => onChange(key)}
              aria-pressed={mode === "pick" ? selected : isBlocked}
              aria-label={`${d} ${MONTHS[view.m]}${taken ? ", booked" : ""}${isBlocked ? ", blocked" : ""}`}
            >
              {d}
            </button>
          );
        })}
      </div>
      <p className="cal-legend muted">
        {mode === "pick" ? (
          <><span className="dot sel" /> Selected <span className="dot taken" /> Unavailable</>
        ) : (
          <><span className="dot blocked" /> Blocked by you <span className="dot taken" /> Booked</>
        )}
      </p>
    </div>
  );
}
