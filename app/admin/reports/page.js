import Link from "next/link";
import { requireRole } from "@/lib/auth";
import Empty from "@/components/ui/Empty";
import ReportForm from "@/components/admin/ReportResolveForm";
import { formatDateTime } from "@/lib/format";

export default async function AdminReports({ searchParams }) {
  const sp = await searchParams;
  const { supabase } = await requireRole(["admin"], "/admin/reports");
  const status = ["open", "resolved", "dismissed"].includes(sp.status) ? sp.status : "open";
  const { data } = await supabase
    .from("reports")
    .select("*, reporter:profiles(full_name, email, role), booking:bookings(id, ref), photographer:photographers(display_name, slug)")
    .eq("status", status)
    .order("created_at", { ascending: false })
    .limit(100);
  return (
    <>
      <h1 className="h1">Reports</h1>
      <div className="chips">
        {["open", "resolved", "dismissed"].map((s) => <Link key={s} href={`/admin/reports?status=${s}`} className={`chip ${status === s ? "on" : ""}`}>{s}</Link>)}
      </div>
      {(data ?? []).length === 0 ? <Empty>No {status} reports.</Empty> : (
        <ul className="stack">
          {data.map((r) => (
            <li key={r.id} className="panel stack-sm">
              <div className="head-row">
                <strong>{r.reporter?.full_name} <span className="role-tag">{r.reporter?.role}</span></strong>
                <span className="muted small">{formatDateTime(r.created_at)}</span>
              </div>
              <p className="pre">{r.reason}</p>
              <p className="small">
                {r.booking && <>Booking <Link className="textlink" href={`/admin/bookings/${r.booking.id}`}>{r.booking.ref}</Link> · </>}
                {r.photographer && <>Photographer <Link className="textlink" href={`/photographers/${r.photographer.slug}`}>{r.photographer.display_name}</Link> · </>}
                <a className="textlink" href={`mailto:${r.reporter?.email}`}>{r.reporter?.email}</a>
              </p>
              {r.admin_note && <p className="note small">Admin note: {r.admin_note}</p>}
              <ReportForm id={r.id} status={r.status} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
