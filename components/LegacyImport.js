"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { importLegacyBookings } from "@/lib/actions/bookings";

const KEY = "lensbook.bookings.v1";
const DONE = "lensbook.bookings.v1.migrated";

// Earlier versions of Lensbook saved bookings only in this browser.
// Offer to move future-dated ones into the account (never silently, never deleting data).
export default function LegacyImport() {
  const [items, setItems] = useState(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const router = useRouter();

  useEffect(() => {
    try {
      if (localStorage.getItem(DONE)) return;
      const raw = localStorage.getItem(KEY);
      const list = raw ? JSON.parse(raw) : null;
      if (Array.isArray(list) && list.length) setItems(list);
    } catch {}
  }, []);

  if (!items) return null;

  function download() {
    const blob = new Blob([JSON.stringify(items, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "lensbook-browser-bookings-backup.json";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function run() {
    setBusy(true);
    const res = await importLegacyBookings(items);
    setBusy(false);
    setResult(res);
    if (res.ok) {
      try { localStorage.setItem(DONE, new Date().toISOString()); } catch {}
      router.refresh();
    }
  }

  function dismiss() {
    try { localStorage.setItem(DONE, "dismissed"); } catch {}
    setItems(null);
  }

  return (
    <div className="note legacy">
      <h3>Bookings saved in this browser</h3>
      <p>
        We found {items.length} booking{items.length === 1 ? "" : "s"} from the earlier offline version of Lensbook. You can import
        future-dated ones into your account as new booking requests. Old payments were simulated and will not be copied.
        Nothing is deleted from this browser.
      </p>
      {result?.results ? (
        <ul className="small">
          {result.results.map((r) => <li key={r.oldId}><strong>{r.oldId}</strong>: {r.status === "imported" ? r.note : `skipped (${r.note})`}</li>)}
        </ul>
      ) : result && !result.ok ? (
        <p className="alert">{result.error}</p>
      ) : null}
      <div className="row">
        {!result?.ok && <button className="btn primary small" onClick={run} disabled={busy}>{busy ? "Importing…" : "Import bookings"}</button>}
        <button className="btn small" onClick={download}>Download backup</button>
        <button className="textlink" onClick={dismiss}>{result?.ok ? "Close" : "Not now"}</button>
      </div>
    </div>
  );
}
