import { requireRole } from "@/lib/auth";
import Pagination, { pageFrom } from "@/components/ui/Pagination";
import Empty from "@/components/ui/Empty";
import AccountStatusForm from "@/components/admin/AccountStatusForm";
import { formatDate } from "@/lib/format";
import { likeEscape } from "@/lib/validation";

const SIZE = 20;

export default async function AdminUsers({ searchParams }) {
  const sp = await searchParams;
  const page = pageFrom(sp);
  const { supabase, user } = await requireRole(["admin"], "/admin/users");
  let q = supabase.from("profiles").select("*", { count: "exact" });
  if (["customer", "photographer", "admin"].includes(sp.role)) q = q.eq("role", sp.role);
  if (["active", "suspended", "deactivated"].includes(sp.status)) q = q.eq("status", sp.status);
  const term = likeEscape(sp.q);
  if (term) q = q.ilike("email", `%${term}%`);
  const from = (page - 1) * SIZE;
  const { data, count, error } = await q.order("created_at", { ascending: false }).range(from, from + SIZE - 1);

  return (
    <>
      <h1 className="h1">Accounts</h1>
      <form className="filters" method="get">
        <label>Email contains<input name="q" defaultValue={sp.q || ""} /></label>
        <label>Role
          <select name="role" defaultValue={sp.role || ""}><option value="">All roles</option><option value="customer">Customers</option><option value="photographer">Photographers</option><option value="admin">Admins</option></select>
        </label>
        <label>Status
          <select name="status" defaultValue={sp.status || ""}><option value="">Any status</option><option value="active">Active</option><option value="suspended">Suspended</option><option value="deactivated">Deactivated</option></select>
        </label>
        <div className="filter-actions"><button className="btn primary">Filter</button></div>
      </form>
      {error && <p className="alert">Could not load accounts.</p>}
      {(data ?? []).length === 0 ? <Empty>No accounts match.</Empty> : (
        <div className="table-wrap">
          <table className="ledger cards-on-mobile">
            <thead><tr><th>Name</th><th>Role</th><th>Joined</th><th>Status</th><th>Manage</th></tr></thead>
            <tbody>
              {data.map((p) => (
                <tr key={p.id}>
                  <td data-label="Name">{p.full_name}<small>{p.email}{p.phone ? ` · ${p.phone}` : ""}</small></td>
                  <td data-label="Role"><span className="role-tag">{p.role}</span></td>
                  <td data-label="Joined">{formatDate(p.created_at)}</td>
                  <td data-label="Status"><span className={`status st-${p.status}`}>{p.status}</span></td>
                  <td data-label="Manage">{p.id === user.id ? <span className="muted small">You</span> : <AccountStatusForm id={p.id} status={p.status} />}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination page={page} pageSize={SIZE} count={count ?? 0} basePath="/admin/users" params={sp} />
      <p className="muted small">Admin accounts are created only with the provisioning script described in the README. There is no public admin sign-up.</p>
    </>
  );
}
