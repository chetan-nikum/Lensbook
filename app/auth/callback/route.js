import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/validation";

// Handles links from Supabase emails (sign-up confirmation, password reset).
// Supports both the PKCE "?code=" flow and the "?token_hash=&type=" flow.
export async function GET(request) {
  const url = new URL(request.url);
  const next = safeNext(url.searchParams.get("next"), "/dashboard");
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type");
  const supabase = await createClient();

  let error = null;
  if (code) {
    ({ error } = await supabase.auth.exchangeCodeForSession(code));
  } else if (tokenHash && type) {
    ({ error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type }));
  } else {
    error = { message: "missing code" };
  }

  if (error) {
    const to = new URL("/login", url.origin);
    to.searchParams.set("error", "link");
    return NextResponse.redirect(to);
  }
  const dest = type === "recovery" ? "/reset-password" : next;
  return NextResponse.redirect(new URL(dest, url.origin));
}
