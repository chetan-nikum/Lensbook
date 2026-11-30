import PaymentDashboard from "@/components/PaymentDashboard";

export const metadata = { title: "Payments · Lensbook" };

export default function DashboardPage() {
  return (
    <section className="section">
      <h1 className="h1">Payment dashboard</h1>
      <p className="lede">See what has been paid, what is due, and settle a booking.</p>
      <PaymentDashboard />
    </section>
  );
}
