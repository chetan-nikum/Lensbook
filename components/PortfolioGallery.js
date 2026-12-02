"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Photo, { Credit } from "./Photo";

// Masonry gallery with category filter and lightbox. Images come from the database.
export default function PortfolioGallery({ images, categories = [], showFilter = true, showPhotographer = true }) {
  const [filter, setFilter] = useState("all");
  const [open, setOpen] = useState(null);

  const used = useMemo(() => {
    const slugs = new Set(images.map((i) => i.category?.slug).filter(Boolean));
    return categories.filter((c) => slugs.has(c.slug));
  }, [images, categories]);
  const shown = images.filter((p) => filter === "all" || p.category?.slug === filter);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        const i = shown.findIndex((s) => s.id === open.id);
        const next = shown[(i + (e.key === "ArrowRight" ? 1 : -1) + shown.length) % shown.length];
        if (next) setOpen(next);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, shown]);

  if (!images.length) return <p className="empty">No photos published yet.</p>;

  return (
    <>
      {showFilter && used.length > 1 && (
        <div className="chips" role="group" aria-label="Filter by category">
          {[{ slug: "all", name: "All" }, ...used].map((c) => (
            <button key={c.slug} aria-pressed={filter === c.slug} className={`chip ${filter === c.slug ? "on" : ""}`} onClick={() => setFilter(c.slug)}>
              {c.name}
            </button>
          ))}
        </div>
      )}

      <div className="masonry">
        {shown.map((p, i) => (
          <button key={p.id} className="tile" onClick={() => setOpen(p)} aria-label={`Open photo: ${p.caption || "untitled"}`}>
            <Photo img={p} priority={i < 3} sizes="(max-width: 600px) 100vw, (max-width: 1000px) 50vw, 33vw" />
            <span className="tile-cap">
              {p.caption}
              {showPhotographer && p.photographer && <small>{p.photographer.display_name}{p.is_demo ? " · demo" : ""}</small>}
            </span>
          </button>
        ))}
      </div>

      {open && (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label={open.caption || "Photo"} onClick={() => setOpen(null)}>
          <div className="lightbox-body" onClick={(e) => e.stopPropagation()}>
            <Photo img={open} sizes="(max-width: 900px) 100vw, 860px" />
            <div className="lightbox-info">
              <h3>{open.caption}</h3>
              {open.photographer && (
                <p>
                  {open.category?.name ? `${open.category.name} · ` : ""}On{" "}
                  <Link className="textlink" href={`/photographers/${open.photographer.slug}`}>{open.photographer.display_name}</Link>&rsquo;s profile
                  {open.photographer.city ? `, ${open.photographer.city}` : ""}
                </p>
              )}
              <Credit img={open} />
              {open.is_demo && <p className="muted small">Demonstration content: this stock photo was not taken by the fictional photographer above.</p>}
              <div className="row">
                {open.photographer && <Link href={`/book?photographer=${open.photographer.slug}`} className="btn primary">Book {open.photographer.display_name.split(" ")[0]}</Link>}
                <button className="btn" onClick={() => setOpen(null)} autoFocus>Close</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
