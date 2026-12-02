import Link from "next/link";
import { requireRole } from "@/lib/auth";
import Pagination, { pageFrom } from "@/components/ui/Pagination";
import Empty from "@/components/ui/Empty";
import { formatINR, formatDateTime } from "@/lib/format";

const SIZE = 25;

export default async function AdminPayments({ searchParams }) {
  const sp = await searchParams;
  const page = pageFrom(sp);
  const { supabase } = await requireRole(["admin"], "/admin/payments");
  let q = supabase.from("payments").select("*, booking:bookings(id, ref, contact_name, photographer:photographers(display_name)), recorder:profiles(full_name, role)", { count: "exact" });
  if (["advance", "partial", "balance", "refund"].includes(sp.kind)) q = q.eq("kind", sp.kind);
  if (["manual", "simulated"].includes(sp.source)) q = q.eq("source", sp.source);
  const from = (page - 1) * SIZE;
  const { data, count, error } = await q.order("created_at", { ascending: false }).range(from, from + SIZE - 1);
  return (
    <>
      <h1 className="h1">Payment records</h1>
      <p className="lede">No gateway is connected. Every record is either recorded manually by a photographer/admin or simulated by a customer.</p>
      <form className="filters" method="get">
        <label>Type
          <select name="kind" defaultValue={sp.kind || ""}><option value="">All</option><option value="advance">Advance</option><option value="partial">Partial</option><option value="balance">Balance</option><option value="refund">Refund</option></select>
        </label>
        <label>Source
          <select name="source" defaultValue={sp.source || ""}><option value="">All</option><option value="manual">Recorded manually</option><option value="simulated">Simulated</option></select>
        </label>
        <div className="filter-actions"><button className="btn primary">Filter</button></div>
      </form>
      {error && <p className="alert">Could not load payments.</p>}
      {(data ?? []).length === 0 ? <Empty>No payment records.</Empty> : (
        <div className="table-wrap">
          <table className="ledger cards-on-mobile">
            <thead><tr><th>Date</th><th>Booking</th><th>Type</th><th>Source</th><th>Recorded by</th><th>Amount</th></tr></thead>
            <tbody>
              {data.map((p) => (
                <tr key={p.id}>
                  <td data-label="Date">{formatDateTime(p.created_at)}</td>
                  <td data-label="Booking"><Link className="rowbtn" href={`/admin/bookings/${p.booking?.id}`}>{p.booking?.ref}</Link><small>{p.booking?.contact_name} → {p.booking?.photographer?.display_name}</small></td>
                  <td data-label="Type">{p.kind}<small>{p.method}</small></td>
                  <td data-label="Source"><span className={`src src-${p.source}`}>{p.source === "simulated" ? "Simulated" : "Recorded manually"}</span></td>
                  <td data-label="Recorded by">{p.recorder?.full_name || "—"}<small>{p.recorder?.role}</small></td>
                  <td data-label="Amount" className={p.kind === "refund" ? "neg" : ""}>{p.kind === "refund" ? "−" : ""}{formatINR(p.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination page={page} pageSize={SIZE} count={count ?? 0} basePath="/admin/payments" params={sp} />
    </>
  );
}
