import Link from "next/link";
import { requireRole } from "@/lib/auth";
import ToggleForm from "@/components/admin/ToggleForm";
import Stars from "@/components/ui/Stars";
import { setPhotographerPublic } from "@/lib/actions/admin";
import { formatINR } from "@/lib/format";

export default async function AdminPhotographers() {
  const { supabase } = await requireRole(["admin"], "/admin/photographers");
  const { data, error } = await supabase
    .from("photographer_directory")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(500);
  const ids = (data ?? []).map((p) => p.id);
  const { data: owners } = ids.length
    ? await supabase.from("photographers").select("id, user:profiles(email, status)").in("id", ids)
    : { data: [] };
  const ownerOf = Object.fromEntries((owners ?? []).map((o) => [o.id, o.user]));

  return (
    <>
      <h1 className="h1">Photographers</h1>
      <p className="lede">Hide a profile from the directory, or suspend the owner&rsquo;s account from Accounts.</p>
      {error && <p className="alert">Could not load photographers.</p>}
      <div className="table-wrap">
        <table className="ledger cards-on-mobile">
          <thead><tr><th>Photographer</th><th>Account</th><th>From</th><th>Rating</th><th>Listing</th></tr></thead>
          <tbody>
            {(data ?? []).map((p) => {
              const owner = ownerOf[p.id];
              return (
                <tr key={p.id}>
                  <td data-label="Photographer"><Link className="rowbtn" href={`/photographers/${p.slug}`}>{p.display_name}</Link><small>{p.primary_category_name || "—"} · {p.city || "—"}{p.is_demo ? " · demo" : ""}</small></td>
                  <td data-label="Account">{owner ? <>{owner.email}<small className={`st-${owner.status}`}>{owner.status}</small></> : <span className="muted">No login (demo)</span>}</td>
                  <td data-label="From">{p.min_price ? formatINR(p.min_price) : "—"}</td>
                  <td data-label="Rating"><Stars value={p.avg_rating} count={p.review_count} small /></td>
                  <td data-label="Listing">
                    <span className={`status ${p.is_public ? "paid" : "awaiting"}`}>{p.is_public ? "Listed" : "Hidden"}</span>{" "}
                    <ToggleForm action={setPhotographerPublic} id={p.id} field="public" value={!p.is_public} label={p.is_public ? "Hide" : "List"} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
