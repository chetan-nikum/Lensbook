import Link from "next/link";
import { requireRole, getMyPhotographer } from "@/lib/auth";
import { getCategories } from "@/lib/data/public";
import PhotographerProfileForm from "@/components/PhotographerProfileForm";
import AvatarUpload from "@/components/AvatarUpload";

export default async function PhotographerProfilePage({ searchParams }) {
  const sp = await searchParams;
  const { supabase, user } = await requireRole(["photographer"], "/dashboard/photographer/profile");
  const ph = await getMyPhotographer();
  const [categories, { data: mine }] = await Promise.all([
    getCategories(),
    supabase.from("photographer_categories").select("category_id").eq("photographer_id", ph.id),
  ]);
  return (
    <>
      <div className="head-row">
        <h1 className="h1">Public profile</h1>
        <Link className="btn" href={`/photographers/${ph.slug}`}>Preview</Link>
      </div>
      {sp?.welcome && <p className="toast">Welcome to Lensbook! Fill in your profile, add packages and upload a few photos, then publish your profile.</p>}
      <div className="panel stack">
        <h2>Profile photo</h2>
        <AvatarUpload userId={user.id} current={ph.avatar_url} name={ph.display_name} photographer />
        {ph.avatar_credit && <p className="muted small">Current photo: {ph.avatar_credit}. Uploading your own replaces it.</p>}
      </div>
      <div className="panel">
        <PhotographerProfileForm ph={ph} categories={categories} selected={(mine ?? []).map((r) => r.category_id)} />
      </div>
    </>
  );
}
