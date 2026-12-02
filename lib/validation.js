// Small, dependency-free input helpers used by server actions.
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export function text(value, max = 200) {
  if (value == null) return "";
  return String(value).replace(CONTROL, "").trim().slice(0, max);
}

export function optionalText(value, max = 200) {
  const t = text(value, max);
  return t === "" ? null : t;
}

export function int(value, { min = -Infinity, max = Infinity } = {}) {
  const n = Number.parseInt(String(value ?? ""), 10);
  if (!Number.isFinite(n) || n < min || n > max) return null;
  return n;
}

export function bool(value) {
  return value === "on" || value === "true" || value === true || value === "1";
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const uuid = (v) => (UUID.test(String(v ?? "")) ? String(v) : null);

export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v ?? ""));
export const isPhone = (v) => /^[0-9+ -]{7,20}$/.test(String(v ?? "").trim());
export const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v ?? "")) && !Number.isNaN(Date.parse(v));

export function passwordProblem(pw) {
  if (!pw || pw.length < 8) return "Use at least 8 characters.";
  if (!/[A-Za-z]/.test(pw) || !/[0-9]/.test(pw)) return "Use a mix of letters and numbers.";
  if (pw.length > 72) return "Use 72 characters or fewer.";
  return null;
}

// Only allow same-site relative redirects (prevents open redirects).
export function safeNext(next, fallback = "/dashboard") {
  const n = String(next ?? "");
  return n.startsWith("/") && !n.startsWith("//") && !n.startsWith("/\\") ? n : fallback;
}

// Escape characters that have meaning in a PostgREST ilike pattern.
export const likeEscape = (s) => text(s, 60).replace(/[%_\\,()]/g, " ").trim();
