import Link from "next/link";
import { FEATURE_ROWS, ADVANCE_PERCENT } from "@/lib/constants";
import { formatINR } from "@/lib/format";

function cell(p, key) {
  const v = p[key];
  if (key === "hours") return `${Number(v)} hour${Number(v) === 1 ? "" : "s"}`;
  if (key === "edited_photos") return `${v} photos`;
  if (key === "delivery_days") return `${v} days`;
  if (v === true) return <span className="yes">Included</span>;
  if (v === false || v == null || v === "") return <span className="no">Not included</span>;
  return v;
}

// Side-by-side package comparison (kept from the original design, now data-driven).
export default function PackageTable({ packages, photographer, bookable = true }) {
  if (!packages.length) return <p className="muted">No packages published yet.</p>;
  return (
    <div className="table-wrap">
      <table className="compare">
        <thead>
          <tr>
            <td />
            {packages.map((p) => (
              <th key={p.id} className={p.is_popular ? "pop" : ""} scope="col">
                {p.is_popular && <span className="badge">Most booked</span>}
                <span className="pk-name">{p.name}</span>
                <span className="pk-price">{formatINR(p.price)}</span>
                {p.tagline && <span className="muted">{p.tagline}</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {FEATURE_ROWS.map((r) => (
            <tr key={r.key}>
              <th scope="row">{r.label}</th>
              {packages.map((p) => (
                <td key={p.id} className={p.is_popular ? "pop" : ""}>{cell(p, r.key)}</td>
              ))}
            </tr>
          ))}
          <tr>
            <th scope="row">Advance to hold the date</th>
            {packages.map((p) => (
              <td key={p.id} className={p.is_popular ? "pop" : ""}>{formatINR(Math.round((p.price * ADVANCE_PERCENT) / 100))}</td>
            ))}
          </tr>
        </tbody>
        {bookable && photographer && (
          <tfoot>
            <tr>
              <td />
              {packages.map((p) => (
                <td key={p.id} className={p.is_popular ? "pop" : ""}>
                  <Link className={`btn ${p.is_popular ? "primary" : ""}`} href={`/book?photographer=${photographer.slug}&package=${p.id}`}>Choose {p.name}</Link>
                </td>
              ))}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}
