// Turns Supabase / Postgres / Auth errors into messages people can act on.
export function friendlyError(error, fallback = "Something went wrong. Please try again.") {
  if (!error) return fallback;
  const msg = String(error.message || "");
  const code = String(error.code || "");

  if (/fetch failed|Failed to fetch|NetworkError|ECONNREFUSED|ENOTFOUND/i.test(msg)) {
    return "We could not reach the server. Check your connection and try again.";
  }

  // Messages we raise ourselves in the database functions are already friendly.
  if (["P0001", "P0002", "28000"].includes(code)) return msg;
  if (code === "23P01") return "Those dates were just booked by someone else. Please pick another date.";
  if (code === "23505") return "That already exists.";
  if (code === "23514" || code === "22001") return "Some details are not valid. Please check the form and try again.";
  if (code === "23503") return "This item is linked to other records and cannot be removed.";
  if (code === "42501" || /row-level security|permission denied/i.test(msg)) {
    return /row-level security|permission denied/i.test(msg) ? "You do not have permission to do that." : msg;
  }
  if (code === "PGRST116") return "Not found.";

  return authError(error) || fallback;
}

export function authError(error) {
  if (!error) return null;
  const code = String(error.code || "");
  const msg = String(error.message || "");
  if (code === "invalid_credentials" || /invalid login credentials/i.test(msg)) return "Email or password is incorrect.";
  if (code === "email_not_confirmed" || /email not confirmed/i.test(msg)) return "Please confirm your email first. Check your inbox for the link.";
  if (code === "user_already_exists" || /already registered/i.test(msg)) return "An account with this email already exists. Try signing in instead.";
  if (code === "weak_password" || /password should/i.test(msg)) return "That password is too weak. Use at least 8 characters with letters and numbers.";
  if (code === "same_password") return "Your new password must be different from the old one.";
  if (/rate limit|too many/i.test(msg) || code.includes("rate_limit")) return "Too many attempts. Please wait a minute and try again.";
  if (code === "user_banned") return "This account is not active. Please contact support.";
  if (/expired|invalid.*(token|code)|otp/i.test(msg)) return "This link has expired or was already used. Please request a new one.";
  return null;
}

export const ok = (message, extra = {}) => ({ ok: true, message, ...extra });
export const fail = (error, extra = {}) => ({ ok: false, error, ...extra });
