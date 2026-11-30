"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Frame from "./Frame";
import { EVENT_TYPES, PHOTOS, PHOTOGRAPHERS } from "@/lib/data";

export default function PortfolioGallery() {
  const [filter, setFilter] = useState("All");
  const [open, setOpen] = useState(null);

  const shown = PHOTOS.filter((p) => filter === "All" || p.category === filter);
  const who = (id) => PHOTOGRAPHERS.find((p) => p.id === id);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <div className="chips" role="tablist" aria-label="Filter by event type">
        {["All", ...EVENT_TYPES].map((c) => (
          <button key={c} role="tab" aria-selected={filter === c} className={`chip ${filter === c ? "on" : ""}`} onClick={() => setFilter(c)}>
            {c}
          </button>
        ))}
      </div>

      <div className="masonry">
        {shown.map((p) => (
          <button key={p.id} className="tile" onClick={() => setOpen(p)} aria-label={`Open ${p.title}`}>
            <Frame seed={p.id} ratio={p.ratio} number={p.id} />
            <span className="tile-cap">{p.title}</span>
          </button>
        ))}
      </div>
      {shown.length === 0 && <p className="muted">No photos in this category yet.</p>}

      {open && (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label={open.title} onClick={() => setOpen(null)}>
          <div className="lightbox-body" onClick={(e) => e.stopPropagation()}>
            <Frame seed={open.id} ratio={open.ratio} number={open.id} />
            <div className="lightbox-info">
              <h3>{open.title}</h3>
              <p>{open.category} · by {who(open.by).name}, {who(open.by).city}</p>
              <div className="row">
                <Link href={`/book?photographer=${open.by}`} className="btn primary">Book {who(open.by).name.split(" ")[0]}</Link>
                <button className="btn" onClick={() => setOpen(null)}>Close</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
