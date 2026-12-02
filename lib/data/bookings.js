import { PAGE_SIZE } from "@/lib/constants";

export const BOOKING_SELECT =
  "*, photographer:photographers(id, slug, display_name, city, avatar_url, is_demo, user_id), customer:profiles!bookings_customer_id_fkey(full_name, email, phone)";

// Lists bookings visible to the current user (RLS scopes the rows).
export async function listBookings(supabase, { status, page = 1, pageSize = PAGE_SIZE, photographerId, customerId, upcoming, past, q } = {}) {
  const from = (page - 1) * pageSize;
  let query = supabase.from("bookings").select(BOOKING_SELECT, { count: "exact" });
  if (status && status !== "all") query = query.eq("status", status);
  if (photographerId) query = query.eq("photographer_id", photographerId);
  if (customerId) query = query.eq("customer_id", customerId);
  const today = new Date().toISOString().slice(0, 10);
  if (upcoming) query = query.gte("end_date", today);
  if (past) query = query.lt("end_date", today);
  if (q && /^BK-\d{1,8}$/i.test(q.trim())) query = query.eq("ref", q.trim().toUpperCase());
  query = query.order("event_date", { ascending: !!upcoming }).range(from, from + pageSize - 1);
  const { data, error, count } = await query;
  if (error) throw error;
  return { rows: data ?? [], count: count ?? 0, page, pageSize };
}

export async function getBooking(supabase, id) {
  const { data, error } = await supabase.from("bookings").select(BOOKING_SELECT).eq("id", id).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const [{ data: payments }, { data: review }] = await Promise.all([
    supabase.from("payments").select("*").eq("booking_id", id).order("created_at"),
    supabase.from("reviews").select("*").eq("booking_id", id).maybeSingle(),
  ]);
  return { booking: data, payments: payments ?? [], review: review ?? null };
}
