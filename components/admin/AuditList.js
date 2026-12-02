import { formatDateTime } from "@/lib/format";

const LABEL = {
  "booking.created": "Booking created",
  "booking.status_changed": "Booking status changed",
  "booking.modified": "Booking modified",
  "payment.recorded": "Payment recorded",
  "payment.refund_recorded": "Refund recorded",
  "account.registered": "Account registered",
  "account.status_changed": "Account status changed",
  "package.price_changed": "Package price changed",
  "package.created": "Package created",
  "package.deleted": "Package deleted",
  "review.created": "Review posted",
  "report.created": "Report filed",
};

export default function AuditList({ rows }) {
  return (
    <div className="table-wrap">
      <table className="ledger cards-on-mobile">
        <thead><tr><th>When</th><th>Action</th><th>Who</th><th>Details</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td data-label="When">{formatDateTime(r.created_at)}</td>
              <td data-label="Action">{LABEL[r.action] || r.action}<small>{r.entity} {r.entity_id ? r.entity_id.slice(0, 8) : ""}</small></td>
              <td data-label="Who">{r.actor?.full_name || (r.actor_id ? "User" : "System")}<small>{r.actor?.role}</small></td>
              <td data-label="Details" className="small">
                {Object.entries(r.details || {}).filter(([k]) => !["payment_id", "photographer_id"].includes(k)).map(([k, v]) => (
                  <span key={k} className="kv">{k}: {typeof v === "object" ? JSON.stringify(v) : String(v)}</span>
                ))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
