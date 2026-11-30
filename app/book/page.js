import BookingForm from "@/components/BookingForm";

export const metadata = { title: "Book · Lensbook" };

export default async function BookPage({ searchParams }) {
  const sp = await searchParams;
  return (
    <section className="section">
      <h1 className="h1">Book a photographer</h1>
      <BookingForm initialPackage={sp?.package} initialPhotographer={sp?.photographer} />
    </section>
  );
}
