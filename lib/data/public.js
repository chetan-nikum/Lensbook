import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { PAGE_SIZE } from "@/lib/constants";
import { likeEscape, int } from "@/lib/validation";

export const getCategories = cache(async () => {
  const supabase = await createClient();
  const { data, error } = await supabase.from("categories").select("id, slug, name").eq("is_active", true).order("sort");
  if (error) throw error;
  return data ?? [];
});

// Search + filter photographers. All filters are optional.
export async function searchPhotographers({ q, city, category, maxPrice, sort, page = 1, pageSize = PAGE_SIZE } = {}) {
  const supabase = await createClient();
  const from = (Math.max(1, page) - 1) * pageSize;
  let query = supabase.from("photographer_directory").select("*", { count: "exact" }).eq("is_public", true);

  const name = likeEscape(q);
  if (name) query = query.ilike("display_name", `%${name}%`);
  const place = likeEscape(city);
  if (place) query = query.ilike("city", `%${place}%`);
  if (category && /^[a-z0-9-]{2,40}$/.test(category)) query = query.contains("category_slugs", [category]);
  const max = int(maxPrice, { min: 1, max: 10000000 });
  if (max) query = query.lte("min_price", max);

  if (sort === "price") query = query.order("min_price", { ascending: true, nullsFirst: false });
  else if (sort === "rating") query = query.order("avg_rating", { ascending: false, nullsFirst: false });
  else if (sort === "experience") query = query.order("experience_years", { ascending: false });
  else query = query.order("is_demo", { ascending: true }).order("created_at", { ascending: true });

  const { data, error, count } = await query.range(from, from + pageSize - 1);
  if (error) throw error;
  return { rows: data ?? [], count: count ?? 0, page, pageSize };
}

export async function getCities() {
  const supabase = await createClient();
  const { data } = await supabase.from("photographer_directory").select("city").eq("is_public", true);
  return [...new Set((data ?? []).map((r) => r.city).filter(Boolean))].sort();
}

export const getPhotographerBySlug = cache(async (slug) => {
  if (!/^[a-z0-9-]{3,80}$/.test(String(slug))) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("photographer_directory").select("*").eq("slug", slug).maybeSingle();
  return data ?? null;
});

export async function getPackages(photographerId) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("packages")
    .select("*")
    .eq("photographer_id", photographerId)
    .eq("is_active", true)
    .order("sort")
    .order("price");
  if (error) throw error;
  return data ?? [];
}

export async function getPortfolio({ photographerId, category, limit = 60 } = {}) {
  const supabase = await createClient();
  let query = supabase
    .from("portfolio_images")
    .select("*, category:categories(slug, name), photographer:photographers(id, slug, display_name, city, is_demo)")
    .eq("is_public", true)
    .order("sort")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (photographerId) query = query.eq("photographer_id", photographerId);
  const { data, error } = await query;
  if (error) throw error;
  let rows = data ?? [];
  if (category) rows = rows.filter((r) => r.category?.slug === category);
  return rows;
}

export async function getReviews(photographerId, limit = 20) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("reviews")
    .select("id, rating, comment, reviewer_name, created_at")
    .eq("photographer_id", photographerId)
    .eq("is_hidden", false)
    .order("created_at", { ascending: false })
    .limit(limit);
  return data ?? [];
}
