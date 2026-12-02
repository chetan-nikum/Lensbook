import Link from "next/link";
import Photo from "@/components/Photo";
import PhotographerCard from "@/components/PhotographerCard";
import { searchPhotographers, getPortfolio } from "@/lib/data/public";
import { createClient } from "@/lib/supabase/server";
import { formatINR } from "@/lib/format";

export default async function Home() {
  let photographers = [], strip = [], packs = [], failed = false;
  try {
    const supabase = await createClient();
    const [dir, imgs, pk] = await Promise.all([
      searchPhotographers({ pageSize: 6 }),
      getPortfolio({ limit: 40 }),
      supabase.from("packages").select("id, name, price, tagline, hours, edited_photos, photographer:photographers(slug, display_name)").eq("is_popular", true).eq("is_active", true).order("price").limit(3),
    ]);
    photographers = dir.rows;
    // one photo per photographer for the contact-sheet strip
    const seen = new Set();
    strip = imgs.filter((i) => !seen.has(i.photographer_id) && seen.add(i.photographer_id)).slice(0, 5);
    packs = pk.data ?? [];
  } catch {
    failed = true;
  }

  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <h1>Book a photographer for your event.</h1>
          <p className="lede">
            Look through portfolios, compare packages side by side, check free dates and send a booking request in a few minutes.
          </p>
          <div className="row">
            <Link href="/photographers" className="btn primary">Find a photographer</Link>
            <Link href="/portfolio" className="btn">See portfolios</Link>
          </div>
        </div>

        {strip.length > 0 && (
          <div className="strip" aria-hidden="true">
            {strip.map((img, i) => (
              <div className="strip-cell" key={img.id}>
                <Photo img={img} ratio="3/4" priority sizes="20vw" alt="" />
                <span className="frame-no">{21 + i}</span>
                {i === 2 && <span className="grease" />}
              </div>
            ))}
          </div>
        )}
      </section>

      {failed && (
        <section className="section">
          <p className="alert">We could not load photographers right now. If you are setting up Lensbook, check the Supabase settings in .env.local (see README).</p>
        </section>
      )}

      {photographers.length > 0 && (
        <section className="section">
          <div className="head-row">
            <h2>Photographers you can book</h2>
            <Link href="/photographers" className="textlink">Search all</Link>
          </div>
          <div className="people">
            {photographers.map((p) => <PhotographerCard key={p.id} p={p} />)}
          </div>
        </section>
      )}

      {packs.length > 0 && (
        <section className="section">
          <h2>Popular packages, no surprises</h2>
          <p className="muted">Every photographer publishes clear prices. Pay a 30% advance to hold your date and the rest after the event.</p>
          <div className="mini-packs">
            {packs.map((p) => (
              <Link key={p.id} href={`/book?photographer=${p.photographer?.slug}&package=${p.id}`} className="mini-pack">
                <h3>{p.name} <span className="muted small">by {p.photographer?.display_name}</span></h3>
                <p className="price">{formatINR(p.price)}</p>
                {p.tagline && <p className="muted">{p.tagline}</p>}
                <p>{Number(p.hours)} hours, {p.edited_photos} edited photos</p>
              </Link>
            ))}
          </div>
          <p><Link href="/packages" className="textlink">Compare package details</Link></p>
        </section>
      )}

      <section className="section how">
        <h2>How booking works</h2>
        <ol className="steps">
          <li><strong>Choose</strong> a photographer and a package that fits your event.</li>
          <li><strong>Pick a free date</strong> on their calendar and send your request.</li>
          <li><strong>Get confirmed</strong> by the photographer, then track payments and updates in your dashboard.</li>
        </ol>
        <p className="muted small">Are you a photographer? <Link className="textlink" href="/register?as=photographer">List your services on Lensbook</Link>.</p>
      </section>
    </>
  );
}
