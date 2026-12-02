"use server";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { fail, friendlyError, ok } from "@/lib/errors";
import { text, optionalText, int, bool, uuid, isPhone, isDate } from "@/lib/validation";
import { CUSTOMER_METHODS, MANUAL_METHODS } from "@/lib/constants";

const refresh = () => revalidatePath("/", "layout");

async function activeSession() {
  const s = await getSession();
  if (!s.user || !s.profile) return { error: "Your session has expired. Please sign in again." };
  if (s.profile.status !== "active") return { error: "Your account is not active." };
  return s;
}

export async function createBooking(_prev, formData) {
  const s = await activeSession();
  if (s.error) return fail(s.error);
  if (s.profile.role !== "customer") return fail("Bookings are made from a customer account.");

  const v = {
    photographer_id: uuid(formData.get("photographer_id")),
    package_id: uuid(formData.get("package_id")),
    event_date: text(formData.get("event_date"), 10),
    days: int(formData.get("days"), { min: 1, max: 7 }) ?? 1,
    event_type: text(formData.get("event_type"), 40),
    venue: text(formData.get("venue"), 200),
    city: optionalText(formData.get("city"), 80),
    guests: int(formData.get("guests"), { min: 1, max: 100000 }),
    contact_name: text(formData.get("contact_name"), 120),
    contact_phone: text(formData.get("contact_phone"), 20),
    notes: optionalText(formData.get("notes"), 2000),
    pay_now: bool(formData.get("pay_now")),
    method: CUSTOMER_METHODS.includes(formData.get("method")) ? formData.get("method") : "UPI",
  };

  const errors = {};
  if (!v.photographer_id) errors.photographer = "Choose a photographer.";
  if (!v.package_id) errors.package = "Choose a package.";
  if (!isDate(v.event_date)) errors.date = "Pick a date on the calendar.";
  if (v.contact_name.length < 2) errors.contact_name = "Enter your name.";
  if (!isPhone(v.contact_phone)) errors.contact_phone = "Enter a valid phone number.";
  if (v.venue.length < 2) errors.venue = "Enter the event venue.";
  if (Object.keys(errors).length) return fail("Please fix the highlighted fields.", { errors });

  const { data, error } = await s.supabase.rpc("create_booking", {
    p_photographer_id: v.photographer_id,
    p_package_id: v.package_id,
    p_event_date: v.event_date,
    p_days: v.days,
    p_event_type: v.event_type || "Event",
    p_venue: v.venue,
    p_city: v.city,
    p_guests: v.guests,
    p_contact_name: v.contact_name,
    p_contact_phone: v.contact_phone,
    p_notes: v.notes,
    p_simulate_advance: v.pay_now,
    p_method: v.method,
  });
  if (error) return fail(friendlyError(error), { conflict: error.code === "P0001" && /booked|unavailable/i.test(error.message) });
  refresh();
  return ok("Booking request sent.", { booking: data });
}

const ALLOWED_STATUS = ["confirmed", "rejected", "cancelled", "completed"];

export async function setBookingStatus(_prev, formData) {
  const s = await activeSession();
  if (s.error) return fail(s.error);
  const id = uuid(formData.get("id"));
  const status = String(formData.get("status"));
  const reason = optionalText(formData.get("reason"), 500);
  if (!id || !ALLOWED_STATUS.includes(status)) return fail("Invalid request.");
  if (status === "rejected" && !reason) return fail("Add a short reason so the customer knows why.");

  const { error } = await s.supabase.rpc("set_booking_status", { p_booking_id: id, p_status: status, p_reason: reason });
  if (error) return fail(friendlyError(error));
  refresh();
  const done = { confirmed: "Booking accepted.", rejected: "Booking declined.", cancelled: "Booking cancelled.", completed: "Marked as completed." };
  return ok(done[status]);
}

export async function modifyBooking(_prev, formData) {
  const s = await activeSession();
  if (s.error) return fail(s.error);
  const id = uuid(formData.get("id"));
  const eventDate = text(formData.get("event_date"), 10);
  if (!id) return fail("Invalid request.");
  if (!isDate(eventDate)) return fail("Pick a valid date.");
  const venue = text(formData.get("venue"), 200);
  if (venue.length < 2) return fail("Enter the event venue.");

  const { data, error } = await s.supabase.rpc("modify_booking", {
    p_booking_id: id,
    p_event_date: eventDate,
    p_days: int(formData.get("days"), { min: 1, max: 7 }) ?? 1,
    p_venue: venue,
    p_city: optionalText(formData.get("city"), 80),
    p_guests: int(formData.get("guests"), { min: 1, max: 100000 }),
    p_notes: optionalText(formData.get("notes"), 2000),
    p_package_id: uuid(formData.get("package_id")),
  });
  if (error) return fail(friendlyError(error));
  refresh();
  return ok(data?.status === "pending" ? "Changes saved. The photographer will review them again." : "Changes saved.");
}

const KINDS = ["advance", "partial", "balance", "refund"];

export async function recordPayment(_prev, formData) {
  const s = await activeSession();
  if (s.error) return fail(s.error);
  const id = uuid(formData.get("id"));
  const kind = String(formData.get("kind"));
  const amount = int(formData.get("amount"), { min: 1, max: 100000000 });
  const method = String(formData.get("method"));
  if (!id || !KINDS.includes(kind)) return fail("Invalid request.");
  if (!amount) return fail("Enter a valid amount in whole rupees.");
  const methods = s.profile.role === "customer" ? CUSTOMER_METHODS : MANUAL_METHODS;
  if (!methods.includes(method)) return fail("Choose a payment method.");

  const { error } = await s.supabase.rpc("record_payment", {
    p_booking_id: id,
    p_kind: kind,
    p_amount: amount,
    p_method: method,
    p_note: optionalText(formData.get("note"), 300),
  });
  if (error) return fail(friendlyError(error));
  refresh();
  if (kind === "refund") return ok("Refund recorded.");
  return ok(s.profile.role === "customer" ? "Simulated payment recorded. No real money was charged." : "Payment recorded.");
}

export async function submitReview(_prev, formData) {
  const s = await activeSession();
  if (s.error) return fail(s.error);
  const id = uuid(formData.get("id"));
  const rating = int(formData.get("rating"), { min: 1, max: 5 });
  if (!id) return fail("Invalid request.");
  if (!rating) return fail("Choose a rating from 1 to 5 stars.");
  const { error } = await s.supabase.rpc("submit_review", {
    p_booking_id: id,
    p_rating: rating,
    p_comment: optionalText(formData.get("comment"), 1500),
  });
  if (error) return fail(friendlyError(error));
  refresh();
  return ok("Thanks! Your review is live.");
}

export async function fileReport(_prev, formData) {
  const s = await activeSession();
  if (s.error) return fail(s.error);
  const id = uuid(formData.get("id"));
  const reason = text(formData.get("reason"), 1500);
  if (!id) return fail("Invalid request.");
  if (reason.length < 10) return fail("Please describe the problem in a sentence or two.");
  const { error } = await s.supabase.rpc("file_report", { p_booking_id: id, p_reason: reason });
  if (error) return fail(friendlyError(error));
  refresh();
  return ok("Report sent. An admin will look into it.");
}

// ---------------------------------------------------------------------------
// One-time migration of bookings saved in the browser by the old LocalStorage
// version of Lensbook. Future-dated bookings are re-created as real booking
// requests (subject to the same availability checks). Old "payments" are NOT
// imported because they were simulated and never verified.
// ---------------------------------------------------------------------------
const LEGACY_PHOTOGRAPHERS = { p1: "aarav-sandhu", p2: "mehak-kaur", p3: "kabir-malhotra", p4: "simran-gill", p5: "raghav-bedi" };
const LEGACY_PACKAGES = { basic: "Basic", standard: "Standard", premium: "Premium" };

export async function importLegacyBookings(items) {
  const s = await activeSession();
  if (s.error) return fail(s.error);
  if (s.profile.role !== "customer") return fail("Only customer accounts can import bookings.");
  if (!Array.isArray(items)) return fail("Nothing to import.");

  const today = new Date().toISOString().slice(0, 10);
  const results = [];
  for (const raw of items.slice(0, 50)) {
    const oldId = text(raw?.id, 20) || "?";
    const slug = LEGACY_PHOTOGRAPHERS[raw?.photographerId];
    const pkgName = LEGACY_PACKAGES[raw?.packageId];
    const date = text(raw?.date, 10);
    if (!slug || !pkgName) { results.push({ oldId, status: "skipped", note: "Photographer or package no longer exists." }); continue; }
    if (!isDate(date) || date <= today) { results.push({ oldId, status: "skipped", note: "Event date has passed." }); continue; }

    const { data: ph } = await s.supabase.from("photographers").select("id").eq("slug", slug).maybeSingle();
    const { data: pkg } = ph
      ? await s.supabase.from("packages").select("id").eq("photographer_id", ph.id).eq("name", pkgName).eq("is_active", true).maybeSingle()
      : { data: null };
    if (!ph || !pkg) { results.push({ oldId, status: "skipped", note: "Photographer or package no longer exists." }); continue; }

    const phone = isPhone(raw?.phone) ? text(raw.phone, 20) : null;
    if (!phone) { results.push({ oldId, status: "skipped", note: "Missing a valid phone number." }); continue; }

    const { data, error } = await s.supabase.rpc("create_booking", {
      p_photographer_id: ph.id,
      p_package_id: pkg.id,
      p_event_date: date,
      p_days: 1,
      p_event_type: text(raw?.eventType, 40) || "Event",
      p_venue: text(raw?.venue, 200) || "To be confirmed",
      p_city: null,
      p_guests: null,
      p_contact_name: text(raw?.name, 120) || s.profile.full_name || "Customer",
      p_contact_phone: phone,
      p_notes: [`Imported from browser booking ${oldId}.`, optionalText(raw?.notes, 1500)].filter(Boolean).join(" "),
      p_simulate_advance: false,
      p_method: "UPI",
    });
    if (error) results.push({ oldId, status: "skipped", note: friendlyError(error) });
    else results.push({ oldId, status: "imported", note: `Created ${data.ref}` });
  }
  refresh();
  return ok("Import finished.", { results });
}
