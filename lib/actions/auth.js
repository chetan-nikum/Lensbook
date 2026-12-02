"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { authError, fail, ok } from "@/lib/errors";
import { text, isEmail, passwordProblem, safeNext } from "@/lib/validation";
import { dashboardPathFor } from "@/lib/auth";
import { siteUrl } from "@/lib/site";

export async function signIn(_prev, formData) {
  const email = text(formData.get("email"), 200).toLowerCase();
  const password = String(formData.get("password") ?? "");
  const next = formData.get("next");
  if (!isEmail(email)) return fail("Enter a valid email address.", { email });
  if (!password) return fail("Enter your password.", { email });

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return fail(authError(error) || "We could not sign you in. Please try again.", { email });

  const { data: profile } = await supabase.from("profiles").select("role, status").eq("id", data.user.id).maybeSingle();
  if (profile && profile.status !== "active") {
    await supabase.auth.signOut();
    return fail(`This account is ${profile.status}. Please contact support if you think this is a mistake.`, { email });
  }
  revalidatePath("/", "layout");
  redirect(next ? safeNext(next, dashboardPathFor(profile?.role)) : dashboardPathFor(profile?.role));
}

export async function signUp(_prev, formData) {
  const fullName = text(formData.get("full_name"), 120);
  const email = text(formData.get("email"), 200).toLowerCase();
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  // Only these two roles can ever be chosen at sign-up. The database trigger
  // enforces the same rule, so tampering with this field cannot create an admin.
  const role = formData.get("role") === "photographer" ? "photographer" : "customer";
  const values = { full_name: fullName, email, role };

  if (fullName.length < 2) return fail("Enter your full name.", values);
  if (!isEmail(email)) return fail("Enter a valid email address.", values);
  const pwProblem = passwordProblem(password);
  if (pwProblem) return fail(pwProblem, values);
  if (password !== confirm) return fail("The two passwords do not match.", values);

  const supabase = await createClient();
  const site = await siteUrl();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName, role }, emailRedirectTo: `${site}/auth/callback?next=/dashboard` },
  });
  if (error) return fail(authError(error) || "We could not create your account. Please try again.", values);

  // When email confirmation is on, Supabase returns a user with no identities if
  // the email is already registered (to avoid leaking which emails exist).
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    return fail("An account with this email already exists. Try signing in instead.", values);
  }
  if (data.session) {
    revalidatePath("/", "layout");
    redirect(role === "photographer" ? "/dashboard/photographer/profile?welcome=1" : "/dashboard");
  }
  return ok("Almost done. We sent a confirmation link to " + email + ". Open it to activate your account.", { sent: true });
}

export async function requestPasswordReset(_prev, formData) {
  const email = text(formData.get("email"), 200).toLowerCase();
  if (!isEmail(email)) return fail("Enter a valid email address.", { email });
  const supabase = await createClient();
  const site = await siteUrl();
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${site}/auth/callback?next=/reset-password` });
  const msg = authError(error);
  if (error && msg && /too many/i.test(msg)) return fail(msg, { email });
  // Same answer whether or not the email exists.
  return ok("If an account exists for " + email + ", a reset link is on its way. It expires in one hour.");
}

export async function updatePassword(_prev, formData) {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  const pwProblem = passwordProblem(password);
  if (pwProblem) return fail(pwProblem);
  if (password !== confirm) return fail("The two passwords do not match.");

  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData?.user) return fail("Your reset link has expired. Please request a new one.");
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return fail(authError(error) || "We could not update your password.");
  if (formData.get("stay") === "1") return ok("Password updated.");
  redirect("/dashboard?password=updated");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}
