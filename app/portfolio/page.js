import PortfolioGallery from "@/components/PortfolioGallery";
import { getPortfolio, getCategories } from "@/lib/data/public";

export const metadata = {
  title: "Portfolio",
  description: "Browse wedding, portrait, concert, event and corporate photography from photographers on Lensbook.",
  alternates: { canonical: "/portfolio" },
};

export default async function PortfolioPage() {
  let images = [], categories = [], failed = false;
  try {
    [images, categories] = await Promise.all([getPortfolio({ limit: 120 }), getCategories()]);
  } catch {
    failed = true;
  }
  return (
    <section className="section">
      <h1 className="h1">Portfolio</h1>
      <p className="lede">Pick a category to see work from photographers who shoot it regularly.</p>
      {failed ? <p className="alert">We could not load the portfolio. Please try again.</p> : <PortfolioGallery images={images} categories={categories} />}
      <p className="muted small">Demo profiles use stock photos from Pexels, credited in each photo&rsquo;s details.</p>
    </section>
  );
}
