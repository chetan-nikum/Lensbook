import { requireRole } from "@/lib/auth";
import CategoryForm from "@/components/admin/CategoryForm";

export default async function AdminCategories() {
  const { supabase } = await requireRole(["admin"], "/admin/categories");
  const { data } = await supabase.from("categories").select("*").order("sort");
  return (
    <>
      <h1 className="h1">Photography categories</h1>
      <p className="lede">Used for search filters, photographer specialties, portfolio filters and event types.</p>
      <div className="stack">
        {(data ?? []).map((c) => <CategoryForm key={c.id} c={c} />)}
        <div className="panel"><h2>Add a category</h2><CategoryForm /></div>
      </div>
    </>
  );
}
