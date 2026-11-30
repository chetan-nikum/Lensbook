import PortfolioGallery from "@/components/PortfolioGallery";

export const metadata = { title: "Portfolio · Lensbook" };

export default function PortfolioPage() {
  return (
    <section className="section">
      <h1 className="h1">Portfolio</h1>
      <p className="lede">Pick an event type to see work from photographers who shoot it regularly.</p>
      <PortfolioGallery />
    </section>
  );
}
