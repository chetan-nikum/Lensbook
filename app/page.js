import Link from "next/link";
import Frame from "@/components/Frame";
import { PHOTOGRAPHERS, PACKAGES, formatINR } from "@/lib/data";

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <h1>Book a photographer for your event.</h1>
          <p className="lede">
            Look through real portfolios, compare packages side by side, pick a free date and pay an advance online.
          </p>
          <div className="row">
            <Link href="/book" className="btn primary">Book a photographer</Link>
            <Link href="/portfolio" className="btn">See portfolios</Link>
          </div>
        </div>

        <div className="strip" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((i) => (
            <div className="strip-cell" key={i}>
              <Frame seed={i + 2} ratio="3/4" number={i + 21} />
              {i === 2 && <span className="grease" />}
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <h2>Photographers you can book</h2>
        <div className="people">
          {PHOTOGRAPHERS.map((p, i) => (
            <Link href={`/book?photographer=${p.id}`} key={p.id} className="person">
              <Frame seed={i} ratio="1/1" label={p.name} />
              <div>
                <h3>{p.name}</h3>
                <p>{p.specialty} · {p.city}</p>
                <p className="muted">{p.bio}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="section">
        <h2>Three packages, no surprises</h2>
        <div className="mini-packs">
          {PACKAGES.map((p) => (
            <Link key={p.id} href={`/book?package=${p.id}`} className="mini-pack">
              <h3>{p.name}</h3>
              <p className="price">{formatINR(p.price)}</p>
              <p className="muted">{p.tagline}</p>
              <p>{p.features.hours}, {p.features.edited}</p>
            </Link>
          ))}
        </div>
        <p><Link href="/packages" className="textlink">Compare all package details</Link></p>
      </section>
    </>
  );
}
