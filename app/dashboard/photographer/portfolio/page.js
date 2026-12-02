import { requireRole, getMyPhotographer } from "@/lib/auth";
import PortfolioManager from "@/components/PortfolioManager";
import { getCategories } from "@/lib/data/public";

export default async function PortfolioPage() {
  const { supabase } = await requireRole(["photographer"], "/dashboard/photographer/portfolio");
  const ph = await getMyPhotographer();
  const [{ data: images }, categories] = await Promise.all([
    supabase.from("portfolio_images").select("*, category:categories(slug, name)").eq("photographer_id", ph.id).order("sort").order("created_at", { ascending: false }),
    getCategories(),
  ]);
  return (
    <>
      <h1 className="h1">Portfolio</h1>
      <p className="lede">Upload your best work. JPG, PNG or WebP, up to 5 MB each and at least 400 px on each side.</p>
      <PortfolioManager photographerId={ph.id} images={images ?? []} categories={categories} defaultCategory={ph.primary_category_id} />
    </>
  );
}
