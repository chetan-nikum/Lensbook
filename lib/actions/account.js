"use server";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { fail, friendlyError, ok } from "@/lib/errors";
import { text, optionalText, isPhone, uuid } from "@/lib/validation";
import { storageUrl } from "@/lib/images";

export async function updateProfile(_prev, formData) {
  const { supabase, user, profile } = await getSession();
  if (!user || !profile) return fail("Your session has expired. Please sign in again.");
  if (profile.status !== "active") return fail("Your account is not active.");
  const full_name = text(formData.get("full_name"), 120);
  const phone = optionalText(formData.get("phone"), 20);
  if (full_name.length < 2) return fail("Enter your full name.");
  if (phone && !isPhone(phone)) return fail("Enter a valid phone number (digits, spaces, + or -).");
  const { error } = await supabase
    .from("profiles")
    .update({ full_name, phone, city: optionalText(formData.get("city"), 80) })
    .eq("id", user.id);
  if (error) return fail(friendlyError(error));
  revalidatePath("/", "layout");
  return ok("Profile saved.");
}

export async function setProfileAvatar(path) {
  const { supabase, user, profile } = await getSession();
  if (!user || profile?.status !== "active") return fail("Your session has expired. Please sign in again.");
  if (!new RegExp(`^${user.id}/[0-9a-f-]{36}\\.(jpg|jpeg|png|webp)$`).test(String(path))) return fail("Invalid upload path.");
  const { error } = await supabase.from("profiles").update({ avatar_url: storageUrl("avatars", path) }).eq("id", user.id);
  if (error) return fail(friendlyError(error));
  revalidatePath("/", "layout");
  return ok("Profile photo updated.");
}

export async function markNotificationsRead(ids) {
  const { supabase, user } = await getSession();
  if (!user) return fail("Please sign in again.");
  const list = Array.isArray(ids) ? ids.map(uuid).filter(Boolean).slice(0, 200) : null;
  const { error } = await supabase.rpc("mark_notifications_read", { p_ids: list && list.length ? list : null });
  if (error) return fail(friendlyError(error));
  revalidatePath("/", "layout");
  return ok("Marked as read.");
}

export async function markAllReadAction() {
  return markNotificationsRead(null);
}
