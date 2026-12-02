import { STATUS_LABEL } from "./constants";

export const formatINR = (n) => "₹" + Number(n || 0).toLocaleString("en-IN");

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Dates from Postgres arrive as "YYYY-MM-DD"; format without timezone shifts.
export function formatDate(d) {
  if (!d) return "";
  const [y, m, day] = String(d).slice(0, 10).split("-").map(Number);
  return `${day} ${MONTHS[m - 1]} ${y}`;
}

export function formatDateRange(start, end) {
  if (!end || end === start) return formatDate(start);
  return `${formatDate(start)} – ${formatDate(end)}`;
}

export function formatDateTime(ts) {
  if (!ts) return "";
  const d = new Date(ts);
  return d.toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function todayKey(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export const statusLabel = (s) => STATUS_LABEL[s] || s;

// Payment progress for a booking row.
export function paymentState(b) {
  const net = (b.amount_paid || 0) - (b.amount_refunded || 0);
  if (b.refund_status && b.refund_status !== "none") {
    return { key: "refund", label: { pending: "Refund pending", partial: "Partly refunded", refunded: "Refunded" }[b.refund_status] };
  }
  if (net <= 0) return { key: "awaiting", label: "Unpaid" };
  if (net >= b.total_amount) return { key: "paid", label: "Fully paid" };
  if (net >= b.advance_amount) return { key: "partial", label: "Advance paid" };
  return { key: "partial", label: "Partly paid" };
}

// Nothing is due on a closed (cancelled/rejected) booking.
export const balanceOf = (b) =>
  ["cancelled", "rejected"].includes(b.status) ? 0 : Math.max(0, (b.total_amount || 0) - (b.amount_paid || 0));

export const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
