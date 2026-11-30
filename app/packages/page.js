import Link from "next/link";
import { PACKAGES, FEATURE_ROWS, ADVANCE_PERCENT, formatINR } from "@/lib/data";

export const metadata = { title: "Packages · Lensbook" };

function Cell({ value }) {
  if (value === true) return <span className="yes" aria-label="Included">Included</span>;
  if (value === false) return <span className="no" aria-label="Not included">Not included</span>;
  return <>{value}</>;
}

export default function PackagesPage() {
  return (
    <section className="section">
      <h1 className="h1">Compare packages</h1>
      <p className="lede">
        Every package includes travel within your city. Pay {ADVANCE_PERCENT}% to hold your date and the rest after the event.
      </p>

      <div className="table-wrap">
        <table className="compare">
          <thead>
            <tr>
              <td />
              {PACKAGES.map((p) => (
                <th key={p.id} className={p.popular ? "pop" : ""}>
                  {p.popular && <span className="badge">Most booked</span>}
                  <span className="pk-name">{p.name}</span>
                  <span className="pk-price">{formatINR(p.price)}</span>
                  <span className="muted">{p.tagline}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {FEATURE_ROWS.map((r) => (
              <tr key={r.key}>
                <th scope="row">{r.label}</th>
                {PACKAGES.map((p) => (
                  <td key={p.id} className={p.popular ? "pop" : ""}><Cell value={p.features[r.key]} /></td>
                ))}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td />
              {PACKAGES.map((p) => (
                <td key={p.id} className={p.popular ? "pop" : ""}>
                  <Link className={`btn ${p.popular ? "primary" : ""}`} href={`/book?package=${p.id}`}>Choose {p.name}</Link>
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}
