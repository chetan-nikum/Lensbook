"use server";
import { revalidatePath } from "next/cache";
import { getSession, getMyPhotographer } from "@/lib/auth";
import { fail, friendlyError, ok } from "@/lib/errors";
import { text, optionalText, int, bool, uuid, isDate } from "@/lib/validation";
import { storageUrl } from "@/lib/images";

const refresh = () => revalidatePath("/", "layout");

// Every action here re-checks on the server that the caller is an active
// photographer and only touches their own rows (RLS enforces the same).
async function me() {
  const s = await getSession();
  if (!s.user || !s.profile) return { error: "Your session has expired. Please sign in again." };
  if (s.profile.status !== "active") return { error: "Your account is not active." };
  if (s.profile.role !== "photographer") return { error: "Only photographer accounts can do this." };
  const ph = await getMyPhotographer();
  if (!ph) return { error: "Your photographer profile was not found." };
  return { ...s, ph };
}

export async function updatePhotographerProfile(_prev, formData) {
  const s = await me();
  if (s.error) return fail(s.error);
  const display_name = text(formData.get("display_name"), 80);
  if (display_name.length < 2) return fail("Enter the name shown on your profile.");
  const primary = int(formData.get("primary_category_id"), { min: 1 });
  const categoryIds = [...new Set(formData.getAll("categories").map((c) => int(c, { min: 1 })).filter(Boolean))];
  if (primary && !categoryIds.includes(primary)) categoryIds.push(primary);
  const is_public = bool(formData.get("is_public"));

  if (is_public) {
    const { count } = await s.supabase.from("packages").select("id", { count: "exact", head: true }).eq("photographer_id", s.ph.id).eq("is_active", true);
    if (!count) return fail("Add at least one active package before publishing your profile.");
  }

  const { error } = await s.supabase
    .from("photographers")
    .update({
      display_name,
      headline: optionalText(formData.get("headline"), 140),
      bio: optionalText(formData.get("bio"), 2000),
      city: optionalText(formData.get("city"), 80),
      experience_years: int(formData.get("experience_years"), { min: 0, max: 60 }) ?? 0,
      primary_category_id: primary,
      is_public,
    })
    .eq("id", s.ph.id);
  if (error) return fail(friendlyError(error));

  // Sync specialties.
  const { data: current } = await s.supabase.from("photographer_categories").select("category_id").eq("photographer_id", s.ph.id);
  const have = new Set((current ?? []).map((r) => r.category_id));
  const remove = [...have].filter((id) => !categoryIds.includes(id));
  const add = categoryIds.filter((id) => !have.has(id));
  if (remove.length) {
    const { error: e } = await s.supabase.from("photographer_categories").delete().eq("photographer_id", s.ph.id).in("category_id", remove);
    if (e) return fail(friendlyError(e));
  }
  if (add.length) {
    const { error: e } = await s.supabase.from("photographer_categories").insert(add.map((category_id) => ({ photographer_id: s.ph.id, category_id })));
    if (e) return fail(friendlyError(e));
  }
  refresh();
  return ok(is_public ? "Profile saved and visible to customers." : "Profile saved. It is hidden until you publish it.");
}

function packageFields(formData) {
  return {
    name: text(formData.get("name"), 60),
    tagline: optionalText(formData.get("tagline"), 140),
    price: int(formData.get("price"), { min: 500, max: 10000000 }),
    hours: Number.parseFloat(formData.get("hours")) || null,
    photographers_on_site: int(formData.get("photographers_on_site"), { min: 1, max: 10 }) ?? 1,
    edited_photos: int(formData.get("edited_photos"), { min: 0, max: 10000 }) ?? 0,
    delivery_days: int(formData.get("delivery_days"), { min: 1, max: 365 }) ?? 10,
    online_gallery: bool(formData.get("online_gallery")),
    album: optionalText(formData.get("album"), 80),
    video: optionalText(formData.get("video"), 80),
    includes_raw: bool(formData.get("includes_raw")),
    is_popular: bool(formData.get("is_popular")),
    is_active: formData.has("has_active") ? bool(formData.get("is_active")) : true,
  };
}

export async function savePackage(_prev, formData) {
  const s = await me();
  if (s.error) return fail(s.error);
  const id = uuid(formData.get("id"));
  const f = packageFields(formData);
  if (f.name.length < 2) return fail("Give the package a name.");
  if (!f.price) return fail("Enter a price between ₹500 and ₹1,00,00,000.");
  if (!f.hours || f.hours <= 0 || f.hours > 240) return fail("Enter coverage hours between 0.5 and 240.");

  const q = id
    ? s.supabase.from("packages").update(f).eq("id", id).eq("photographer_id", s.ph.id).select("id")
    : s.supabase.from("packages").insert({ ...f, photographer_id: s.ph.id }).select("id");
  const { data, error } = await q;
  if (error) return fail(friendlyError(error));
  if (!data?.length) return fail("Package not found.");
  refresh();
  return ok(id ? "Package updated." : "Package added.");
}

export async function deletePackage(_prev, formData) {
  const s = await me();
  if (s.error) return fail(s.error);
  const id = uuid(formData.get("id"));
  if (!id) return fail("Invalid request.");
  const { error, count } = await s.supabase.from("packages").delete({ count: "exact" }).eq("id", id).eq("photographer_id", s.ph.id);
  if (error) return fail(friendlyError(error));
  if (!count) return fail("Package not found.");
  refresh();
  return ok("Package deleted. Existing bookings keep their package details.");
}

// Called by the uploader after the file is in Storage under "<photographer_id>/".
export async function registerPortfolioImage({ path, caption, categoryId, width, height }) {
  const s = await me();
  if (s.error) return fail(s.error);
  const cleanPath = String(path || "");
  if (!new RegExp(`^${s.ph.id}/[0-9a-f-]{36}\\.(jpg|jpeg|png|webp)$`).test(cleanPath)) return fail("Invalid upload path.");

  const { error } = await s.supabase.from("portfolio_images").insert({
    photographer_id: s.ph.id,
    storage_path: cleanPath,
    caption: text(caption, 200),
    category_id: int(categoryId, { min: 1 }),
    width: int(width, { min: 1, max: 20000 }),
    height: int(height, { min: 1, max: 20000 }),
    sort: 100,
  });
  if (error) {
    await s.supabase.storage.from("portfolio").remove([cleanPath]);
    return fail(friendlyError(error));
  }
  refresh();
  return ok("Photo added to your portfolio.");
}

export async function updatePortfolioImage(_prev, formData) {
  const s = await me();
  if (s.error) return fail(s.error);
  const id = uuid(formData.get("id"));
  if (!id) return fail("Invalid request.");
  const { data, error } = await s.supabase
    .from("portfolio_images")
    .update({
      caption: text(formData.get("caption"), 200),
      category_id: int(formData.get("category_id"), { min: 1 }),
      sort: int(formData.get("sort"), { min: 0, max: 9999 }) ?? 0,
    })
    .eq("id", id)
    .eq("photographer_id", s.ph.id)
    .select("id");
  if (error) return fail(friendlyError(error));
  if (!data?.length) return fail("Photo not found.");
  refresh();
  return ok("Saved.");
}

export async function deletePortfolioImage(_prev, formData) {
  const s = await me();
  if (s.error) return fail(s.error);
  const id = uuid(formData.get("id"));
  if (!id) return fail("Invalid request.");
  const { data: img } = await s.supabase.from("portfolio_images").select("id, storage_path").eq("id", id).eq("photographer_id", s.ph.id).maybeSingle();
  if (!img) return fail("Photo not found.");
  const { error } = await s.supabase.from("portfolio_images").delete().eq("id", id);
  if (error) return fail(friendlyError(error));
  if (img.storage_path) await s.supabase.storage.from("portfolio").remove([img.storage_path]);
  refresh();
  return ok("Photo deleted.");
}

export async function toggleUnavailable(day, note) {
  const s = await me();
  if (s.error) return fail(s.error);
  if (!isDate(day)) return fail("Invalid date.");
  const { data: existing } = await s.supabase.from("unavailable_dates").select("day").eq("photographer_id", s.ph.id).eq("day", day).maybeSingle();
  const { error } = existing
    ? await s.supabase.from("unavailable_dates").delete().eq("photographer_id", s.ph.id).eq("day", day)
    : await s.supabase.from("unavailable_dates").insert({ photographer_id: s.ph.id, day, note: optionalText(note, 140) });
  if (error) return fail(friendlyError(error));
  refresh();
  return ok(existing ? "Date opened for bookings." : "Date blocked.", { blocked: !existing });
}

export async function setPhotographerAvatar(path) {
  const s = await me();
  if (s.error) return fail(s.error);
  if (!new RegExp(`^${s.user.id}/[0-9a-f-]{36}\\.(jpg|jpeg|png|webp)$`).test(String(path))) return fail("Invalid upload path.");
  const url = storageUrl("avatars", path);
  const { error } = await s.supabase.from("photographers").update({ avatar_url: url }).eq("id", s.ph.id);
  if (error) return fail(friendlyError(error));
  await s.supabase.from("profiles").update({ avatar_url: url }).eq("id", s.user.id);
  refresh();
  return ok("Profile photo updated.");
}
