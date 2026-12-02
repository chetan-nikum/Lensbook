import { createClient } from "@supabase/supabase-js";

export const revalidate = 3600;

export default async function sitemap() {
  const site = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  const pages = ["", "/photographers", "/portfolio", "/packages", "/register"].map((p) => ({ url: `${site}${p}`, changeFrequency: "weekly", priority: p === "" ? 1 : 0.7 }));
  try {
    // Anonymous client: only publicly visible profiles are returned (RLS).
    const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
    const { data } = await supabase.from("photographers").select("slug, updated_at").eq("is_public", true).limit(5000);
    return [...pages, ...(data ?? []).map((p) => ({ url: `${site}/photographers/${p.slug}`, lastModified: p.updated_at, priority: 0.8 }))];
  } catch {
    return pages;
  }
}
