import Link from "next/link";
import { StatusBadge, PaymentBadge } from "@/components/ui/StatusBadge";
import { formatINR, formatDateRange, balanceOf } from "@/lib/format";

// Responsive bookings table. `hrefBase` decides which dashboard the rows open in.
export default function BookingTable({ rows, hrefBase, show = "photographer" }) {
  return (
    <div className="table-wrap">
      <table className="ledger cards-on-mobile">
        <thead>
          <tr>
            <th>Booking</th>
            <th>Event date</th>
            <th>{show === "customer" ? "Customer" : show === "both" ? "Customer / photographer" : "Photographer"}</th>
            <th>Total</th>
            <th>Balance</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((b) => (
            <tr key={b.id}>
              <td data-label="Booking">
                <Link className="rowbtn" href={`${hrefBase}/${b.id}`}>{b.ref}</Link>
                <small>{b.package_name} · {b.event_type}</small>
              </td>
              <td data-label="Event date">{formatDateRange(b.event_date, b.end_date)}<small>{b.city || b.venue}</small></td>
              <td data-label={show === "customer" ? "Customer" : "Photographer"}>
                {show !== "photographer" && <>{b.contact_name}<small>{b.contact_phone}</small></>}
                {show !== "customer" && <>{show === "both" && <br />}{b.photographer?.display_name}<small>{b.photographer?.city}{b.photographer?.is_demo ? " · demo" : ""}</small></>}
              </td>
              <td data-label="Total">{formatINR(b.total_amount)}</td>
              <td data-label="Balance">{formatINR(balanceOf(b))}<small><PaymentBadge booking={b} /></small></td>
              <td data-label="Status"><StatusBadge status={b.status} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function StatusTabs({ basePath, current = "all", counts = {} }) {
  const tabs = ["all", "pending", "confirmed", "completed", "cancelled", "rejected"];
  return (
    <div className="chips" role="tablist" aria-label="Filter by status">
      {tabs.map((t) => (
        <Link key={t} role="tab" aria-selected={current === t} className={`chip ${current === t ? "on" : ""}`} href={t === "all" ? basePath : `${basePath}?status=${t}`}>
          {t[0].toUpperCase() + t.slice(1)}{counts[t] != null ? ` (${counts[t]})` : ""}
        </Link>
      ))}
    </div>
  );
}
