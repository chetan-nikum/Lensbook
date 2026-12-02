import Link from "next/link";
import BookingForm from "@/components/BookingForm";
import { requireUser } from "@/lib/auth";
import { searchPhotographers, getPackages, getCategories } from "@/lib/data/public";

export const metadata = { title: "Book a photographer", robots: { index: false } };

// Old links used ids like ?photographer=p1&package=standard; keep them working.
const LEGACY = { p1: "aarav-sandhu", p2: "mehak-kaur", p3: "kabir-malhotra", p4: "simran-gill", p5: "raghav-bedi" };

export default async function BookPage({ searchParams }) {
  const sp = await searchParams;
  const { profile } = await requireUser("/book");

  if (profile.role !== "customer") {
    return (
      <section className="section narrow">
        <h1 className="h1">Book a photographer</h1>
        <p className="note">Bookings are made from a customer account. You are signed in as {profile.role === "admin" ? "an admin" : "a photographer"}.</p>
        <Link className="btn" href="/photographers">Browse photographers</Link>
      </section>
    );
  }
  if (profile.status !== "active") {
    return (
      <section className="section narrow">
        <h1 className="h1">Book a photographer</h1>
        <p className="alert">Your account is {profile.status}, so new bookings are turned off.</p>
      </section>
    );
  }

  const [{ rows }, categories] = await Promise.all([searchPhotographers({ pageSize: 100 }), getCategories()]);
  const wanted = LEGACY[sp?.photographer] || sp?.photographer;
  const initial = rows.find((p) => p.slug === wanted || p.id === wanted) || rows[0] || null;
  const packages = initial ? await getPackages(initial.id) : [];
  let initialPackage = packages.find((p) => p.id === sp?.package)?.id;
  if (!initialPackage && sp?.package) initialPackage = packages.find((p) => p.name.toLowerCase() === String(sp.package).toLowerCase())?.id;

  return (
    <section className="section">
      <h1 className="h1">Book a photographer</h1>
      {rows.length === 0 ? (
        <p className="empty">No photographers are taking bookings right now.</p>
      ) : (
        <BookingForm
          photographers={rows.map((p) => ({ id: p.id, slug: p.slug, name: p.display_name, city: p.city, specialty: p.primary_category_name, is_demo: p.is_demo }))}
          eventTypes={categories.map((c) => c.name)}
          initialPhotographer={initial?.id}
          initialPackages={packages}
          initialPackage={initialPackage}
          customer={{ name: profile.full_name, phone: profile.phone || "", city: profile.city || "" }}
        />
      )}
    </section>
  );
}
