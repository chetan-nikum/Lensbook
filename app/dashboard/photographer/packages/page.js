import { requireRole, getMyPhotographer } from "@/lib/auth";
import PackageEditor from "@/components/PackageEditor";
import { formatINR } from "@/lib/format";

export default async function PackagesManager() {
  const { supabase } = await requireRole(["photographer"], "/dashboard/photographer/packages");
  const ph = await getMyPhotographer();
  const { data: packages } = await supabase.from("packages").select("*").eq("photographer_id", ph.id).order("sort").order("price");
  const list = packages ?? [];
  return (
    <>
      <h1 className="h1">Packages &amp; pricing</h1>
      <p className="lede">Customers book one of these packages. Changing a price does not affect bookings already made.</p>
      <div className="stack">
        {list.map((p) => (
          <details key={p.id} className="panel">
            <summary className="pk-summary">
              <strong>{p.name}</strong>
              <span>{formatINR(p.price)}</span>
              <span className="muted small">{Number(p.hours)} h · {p.edited_photos} photos{p.is_popular ? " · featured" : ""}</span>
              {!p.is_active && <span className="status s-cancelled">Hidden</span>}
            </summary>
            <PackageEditor pkg={p} />
          </details>
        ))}
        <details className="panel" open={list.length === 0}>
          <summary><strong>+ Add a package</strong></summary>
          <PackageEditor />
        </details>
      </div>
    </>
  );
}
