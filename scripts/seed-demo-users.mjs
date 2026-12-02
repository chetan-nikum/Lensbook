// OPTIONAL demo logins + sample activity, so you can try every dashboard.
// Run AFTER the migrations and supabase/seed.sql.
//
//   node --env-file=.env.local scripts/seed-demo-users.mjs
//
// Creates (if missing):
//   customer      demo.customer@lensbook.test      / DemoCustomer#2026
//   photographer  demo.photographer@lensbook.test  / DemoPhotog#2026  (manages the demo "Aarav Sandhu" profile)
// plus sample bookings, payments (clearly marked simulated/manual) and one review.
// These are demo accounts: do not run this against a production project with real users.
import { adminClient, ensureUser } from "./_admin-client.mjs";

const supabase = adminClient();
const AARAV = "00000000-0000-4000-8000-000000000001";
const day = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
const must = (r, what) => { if (r.error) { console.error(what, r.error.message); process.exit(1); } return r.data; };

const { user: cust } = await ensureUser(supabase, { email: "demo.customer@lensbook.test", password: "DemoCustomer#2026", fullName: "Harpreet Singh", role: "customer" });
const { user: phot } = await ensureUser(supabase, { email: "demo.photographer@lensbook.test", password: "DemoPhotog#2026", fullName: "Aarav Sandhu", role: "photographer" });
await supabase.from("profiles").update({ phone: "9876543210", city: "Ludhiana" }).eq("id", cust.id);

// Link the demo photographer login to the seeded Aarav Sandhu profile.
const { data: aarav } = await supabase.from("photographers").select("id, user_id").eq("id", AARAV).maybeSingle();
if (!aarav) { console.error("Run supabase/seed.sql first."); process.exit(1); }
if (aarav.user_id !== phot.id) {
  await supabase.from("photographers").delete().eq("user_id", phot.id).neq("id", AARAV);
  must(await supabase.from("photographers").update({ user_id: phot.id }).eq("id", AARAV), "Link profile:");
}

const { count } = await supabase.from("bookings").select("id", { count: "exact", head: true }).eq("customer_id", cust.id);
if (count) { console.log("Demo bookings already exist. Done."); process.exit(0); }

const { data: pk } = await supabase.from("packages").select("id, name, price").eq("photographer_id", AARAV);
const pkg = Object.fromEntries(pk.map((p) => [p.name, p]));
const base = { customer_id: cust.id, photographer_id: AARAV, contact_name: "Harpreet Singh", contact_phone: "9876543210", event_type: "Wedding", city: "Ludhiana" };
const mk = (p, extra) => ({ ...base, package_id: p.id, package_name: p.name, total_amount: p.price, advance_amount: Math.round(p.price * 0.3), ...extra });

const rows = must(await supabase.from("bookings").insert([
  mk(pkg.Standard, { event_date: day(-30), end_date: day(-30), venue: "Grand Palace banquet hall", guests: 250, status: "completed", notes: "Demo booking" }),
  mk(pkg.Premium,  { event_date: day(14),  end_date: day(15),  venue: "Hotel Hyatt lawns",        guests: 400, status: "confirmed", notes: "Sangeet on day one, wedding on day two. Demo booking" }),
  mk(pkg.Basic,    { event_date: day(21),  end_date: day(21),  venue: "Gurdwara Sahib, Model Town", guests: 80, status: "pending",  notes: "Morning ceremony only. Demo booking" }),
]).select("id, ref, total_amount, advance_amount, status"), "Bookings:");
const [done, upcoming, pending] = rows;

must(await supabase.from("payments").insert([
  { booking_id: done.id, kind: "advance", source: "simulated", amount: done.advance_amount, method: "UPI", note: "Demo data. Simulated payment.", recorded_by: cust.id },
  { booking_id: done.id, kind: "balance", source: "manual", amount: done.total_amount - done.advance_amount, method: "Cash", note: "Demo data. Recorded manually.", recorded_by: phot.id },
  { booking_id: upcoming.id, kind: "advance", source: "simulated", amount: upcoming.advance_amount, method: "Card", note: "Demo data. Simulated payment.", recorded_by: cust.id },
]), "Payments:");

must(await supabase.from("reviews").insert({ booking_id: done.id, photographer_id: AARAV, customer_id: cust.id, reviewer_name: "Harpreet", rating: 5, comment: "Demo review: calm on the day and the gallery arrived on time." }), "Review:");

await supabase.from("notifications").insert([
  { user_id: phot.id, type: "booking.requested", title: `New booking request ${pending.ref}`, body: "Harpreet Singh wants Basic. (Demo data)", link: `/dashboard/photographer/bookings/${pending.id}` },
  { user_id: cust.id, type: "booking.confirmed", title: `Booking ${upcoming.ref} accepted`, body: "Aarav Sandhu accepted your booking. (Demo data)", link: `/dashboard/customer/bookings/${upcoming.id}` },
]);

console.log("Demo users and sample activity created:");
console.log("  customer      demo.customer@lensbook.test     / DemoCustomer#2026");
console.log("  photographer  demo.photographer@lensbook.test / DemoPhotog#2026");
