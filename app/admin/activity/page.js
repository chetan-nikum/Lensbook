import { requireRole } from "@/lib/auth";
import AuditList from "@/components/admin/AuditList";
import Pagination, { pageFrom } from "@/components/ui/Pagination";

const SIZE = 40;
const ENTITIES = ["booking", "profile", "package", "photographer", "portfolio_image", "review", "report", "category"];

export default async function AdminActivity({ searchParams }) {
  const sp = await searchParams;
  const page = pageFrom(sp);
  const { supabase } = await requireRole(["admin"], "/admin/activity");
  let q = supabase.from("audit_log").select("*, actor:profiles(full_name, role)", { count: "exact" });
  if (ENTITIES.includes(sp.entity)) q = q.eq("entity", sp.entity);
  const from = (page - 1) * SIZE;
  const { data, count } = await q.order("created_at", { ascending: false }).range(from, from + SIZE - 1);
  return (
    <>
      <h1 className="h1">Activity log</h1>
      <p className="lede">Booking status changes, payment updates, account management and pricing changes are recorded automatically.</p>
      <form className="filters" method="get">
        <label>Type
          <select name="entity" defaultValue={sp.entity || ""}>
            <option value="">Everything</option>
            {ENTITIES.map((e) => <option key={e} value={e}>{e.replace("_", " ")}</option>)}
          </select>
        </label>
        <div className="filter-actions"><button className="btn primary">Filter</button></div>
      </form>
      <AuditList rows={data ?? []} />
      <Pagination page={page} pageSize={SIZE} count={count ?? 0} basePath="/admin/activity" params={sp} />
    </>
  );
}
