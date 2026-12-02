import Link from "next/link";
import { requireRole } from "@/lib/auth";
import AuditList from "@/components/admin/AuditList";
import { formatINR } from "@/lib/format";

export default async function AdminHome() {
  const { supabase } = await requireRole(["admin"], "/admin");
  const [{ data: stats, error }, { data: activity }, { data: refunds }] = await Promise.all([
    supabase.rpc("admin_stats"),
    supabase.from("audit_log").select("*, actor:profiles(full_name, role)").order("created_at", { ascending: false }).limit(12),
    supabase.from("bookings").select("id, ref, contact_name, amount_paid, amount_refunded, photographer:photographers(display_name)").eq("refund_status", "pending").limit(10),
  ]);
  const s = stats || {};
  return (
    <>
      <h1 className="h1">Platform overview</h1>
      {error && <p className="alert">Could not load statistics.</p>}
      <div className="stats">
        <div><span className="stat-n">{s.customers ?? "–"}</span><span className="muted">Customers</span></div>
        <div><span className="stat-n">{s.photographers ?? "–"}</span><span className="muted">Photographers</span></div>
        <div><span className="stat-n">{s.bookings ?? "–"}</span><span className="muted">Bookings ({s.pending ?? 0} pending)</span></div>
        <div><span className="stat-n">{formatINR(s.received)}</span><span className="muted">Payments recorded</span></div>
        <div><span className="stat-n due">{s.open_reports ?? 0}</span><span className="muted">Open reports</span></div>
        <div><span className="stat-n">{s.suspended ?? 0}</span><span className="muted">Inactive accounts</span></div>
      </div>
      {refunds?.length > 0 && (
        <div className="note">
          <h3>Refunds waiting to be settled</h3>
          <ul>
            {refunds.map((b) => (
              <li key={b.id}><Link className="textlink" href={`/admin/bookings/${b.id}`}>{b.ref}</Link> · {b.contact_name} · {b.photographer?.display_name} · {formatINR(b.amount_paid - b.amount_refunded)} to refund</li>
            ))}
          </ul>
        </div>
      )}
      <div className="head-row"><h2>Recent activity</h2><Link className="textlink" href="/admin/activity">Full log</Link></div>
      <AuditList rows={activity ?? []} />
    </>
  );
}
