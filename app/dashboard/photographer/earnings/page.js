import { requireRole, getMyPhotographer } from "@/lib/auth";
import Pagination, { pageFrom } from "@/components/ui/Pagination";
import Empty from "@/components/ui/Empty";
import Link from "next/link";
import { formatINR, formatDateTime } from "@/lib/format";

const SIZE = 25;

export default async function EarningsPage({ searchParams }) {
  const sp = await searchParams;
  const page = pageFrom(sp);
  const { supabase } = await requireRole(["photographer"], "/dashboard/photographer/earnings");
  const ph = await getMyPhotographer();
  const from = (page - 1) * SIZE;

  const [{ data: all }, { data: rows, count }, { data: open }] = await Promise.all([
    supabase.from("payments").select("amount, kind, source, created_at, booking:bookings!inner(photographer_id)").eq("booking.photographer_id", ph.id),
    supabase.from("payments").select("*, booking:bookings!inner(id, ref, contact_name, photographer_id)", { count: "exact" }).eq("booking.photographer_id", ph.id).order("created_at", { ascending: false }).range(from, from + SIZE - 1),
    supabase.from("bookings").select("total_amount, amount_paid, refund_status, amount_refunded").eq("photographer_id", ph.id).in("status", ["pending", "confirmed", "completed"]),
  ]);
  const list = all ?? [];
  const sum = (f) => list.filter(f).reduce((s, p) => s + p.amount, 0);
  const manual = sum((p) => p.kind !== "refund" && p.source === "manual");
  const simulated = sum((p) => p.kind !== "refund" && p.source === "simulated");
  const refunded = sum((p) => p.kind === "refund");
  const outstanding = (open ?? []).reduce((s, b) => s + Math.max(0, b.total_amount - b.amount_paid), 0);

  const months = {};
  list.forEach((p) => {
    const k = p.created_at.slice(0, 7);
    months[k] = (months[k] || 0) + (p.kind === "refund" ? -p.amount : p.amount);
  });
  const monthRows = Object.entries(months).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 12);

  return (
    <>
      <h1 className="h1">Earnings</h1>
      <p className="lede">Payment records for your bookings. No gateway is connected: “Recorded manually” means you logged money received offline; “Simulated” means a customer used the demo pay button.</p>
      <div className="stats">
        <div><span className="stat-n">{formatINR(manual)}</span><span className="muted">Recorded manually</span></div>
        <div><span className="stat-n">{formatINR(simulated)}</span><span className="muted">Simulated</span></div>
        <div><span className="stat-n">{formatINR(refunded)}</span><span className="muted">Refunded</span></div>
        <div><span className="stat-n due">{formatINR(outstanding)}</span><span className="muted">Still to collect</span></div>
      </div>

      {monthRows.length > 0 && (
        <div className="panel">
          <h2>By month (net)</h2>
          <div className="bars">
            {monthRows.map(([m, v]) => {
              const max = Math.max(...monthRows.map(([, x]) => Math.abs(x)), 1);
              return (
                <div key={m} className="bar-row">
                  <span>{new Date(m + "-01").toLocaleDateString("en-IN", { month: "short", year: "numeric" })}</span>
                  <span className="bar"><span style={{ width: `${(Math.abs(v) / max) * 100}%` }} /></span>
                  <strong>{formatINR(v)}</strong>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <h2>Payment records</h2>
      {(rows ?? []).length === 0 ? <Empty>No payments recorded yet.</Empty> : (
        <div className="table-wrap">
          <table className="ledger cards-on-mobile">
            <thead><tr><th>Date</th><th>Booking</th><th>Type</th><th>Source</th><th>Method</th><th>Amount</th></tr></thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td data-label="Date">{formatDateTime(p.created_at)}</td>
                  <td data-label="Booking"><Link className="rowbtn" href={`/dashboard/photographer/bookings/${p.booking.id}`}>{p.booking.ref}</Link><small>{p.booking.contact_name}</small></td>
                  <td data-label="Type">{p.kind}</td>
                  <td data-label="Source"><span className={`src src-${p.source}`}>{p.source === "simulated" ? "Simulated" : "Recorded manually"}</span></td>
                  <td data-label="Method">{p.method}{p.note && <small>{p.note}</small>}</td>
                  <td data-label="Amount" className={p.kind === "refund" ? "neg" : ""}>{p.kind === "refund" ? "−" : ""}{formatINR(p.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination page={page} pageSize={SIZE} count={count ?? 0} basePath="/dashboard/photographer/earnings" params={sp} />
    </>
  );
}
