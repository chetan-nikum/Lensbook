"use server";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { fail, friendlyError, ok } from "@/lib/errors";
import { text, optionalText, int, bool, uuid } from "@/lib/validation";

const refresh = () => revalidatePath("/", "layout");

// Server-side admin gate. The database functions check is_admin() again.
async function admin() {
  const s = await getSession();
  if (!s.user || s.profile?.role !== "admin" || s.profile?.status !== "active") return { error: "Admins only." };
  return s;
}

export async function setAccountStatus(_prev, formData) {
  const s = await admin();
  if (s.error) return fail(s.error);
  const id = uuid(formData.get("id"));
  const status = String(formData.get("status"));
  if (!id || !["active", "suspended", "deactivated"].includes(status)) return fail("Invalid request.");
  const { error } = await s.supabase.rpc("admin_set_account_status", { p_user_id: id, p_status: status, p_reason: optionalText(formData.get("reason"), 500) });
  if (error) return fail(friendlyError(error));
  refresh();
  return ok(`Account ${status === "active" ? "activated" : status}.`);
}

export async function setPhotographerPublic(_prev, formData) {
  const s = await admin();
  if (s.error) return fail(s.error);
  const id = uuid(formData.get("id"));
  if (!id) return fail("Invalid request.");
  const pub = bool(formData.get("public"));
  const { error } = await s.supabase.rpc("admin_set_photographer_public", { p_photographer_id: id, p_public: pub });
  if (error) return fail(friendlyError(error));
  refresh();
  return ok(pub ? "Profile listed." : "Profile hidden from the directory.");
}

export async function setImagePublic(_prev, formData) {
  const s = await admin();
  if (s.error) return fail(s.error);
  const id = uuid(formData.get("id"));
  if (!id) return fail("Invalid request.");
  const { error } = await s.supabase.rpc("admin_set_image_public", { p_image_id: id, p_public: bool(formData.get("public")) });
  if (error) return fail(friendlyError(error));
  refresh();
  return ok("Image visibility updated.");
}

export async function setReviewHidden(_prev, formData) {
  const s = await admin();
  if (s.error) return fail(s.error);
  const id = uuid(formData.get("id"));
  if (!id) return fail("Invalid request.");
  const { error } = await s.supabase.rpc("admin_set_review_hidden", { p_review_id: id, p_hidden: bool(formData.get("hidden")) });
  if (error) return fail(friendlyError(error));
  refresh();
  return ok("Review updated.");
}

export async function resolveReport(_prev, formData) {
  const s = await admin();
  if (s.error) return fail(s.error);
  const id = uuid(formData.get("id"));
  const status = String(formData.get("status"));
  if (!id || !["open", "resolved", "dismissed"].includes(status)) return fail("Invalid request.");
  const { error } = await s.supabase.rpc("admin_resolve_report", { p_report_id: id, p_status: status, p_note: optionalText(formData.get("note"), 500) });
  if (error) return fail(friendlyError(error));
  refresh();
  return ok("Report updated.");
}

export async function saveCategory(_prev, formData) {
  const s = await admin();
  if (s.error) return fail(s.error);
  const id = int(formData.get("id"), { min: 1 });
  const name = text(formData.get("name"), 40);
  const slug = (text(formData.get("slug"), 40) || name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  if (name.length < 2) return fail("Enter a category name.");
  if (slug.length < 2) return fail("Enter a slug using letters and numbers.");
  const row = { name, slug, sort: int(formData.get("sort"), { min: 0, max: 999 }) ?? 0, is_active: bool(formData.get("is_active")) };
  const { error } = id ? await s.supabase.from("categories").update(row).eq("id", id) : await s.supabase.from("categories").insert(row);
  if (error) return fail(error.code === "23505" ? "A category with that slug already exists." : friendlyError(error));
  refresh();
  return ok(id ? "Category updated." : "Category added.");
}

export async function deleteCategory(_prev, formData) {
  const s = await admin();
  if (s.error) return fail(s.error);
  const id = int(formData.get("id"), { min: 1 });
  if (!id) return fail("Invalid request.");
  const { error } = await s.supabase.from("categories").delete().eq("id", id);
  if (error) return fail(friendlyError(error));
  refresh();
  return ok("Category deleted. Photos in it are now uncategorised.");
}
