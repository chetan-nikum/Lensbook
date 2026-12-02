import Link from "next/link";
import { notFound } from "next/navigation";
import PackageTable from "@/components/PackageTable";
import PortfolioGallery from "@/components/PortfolioGallery";
import Stars from "@/components/ui/Stars";
import { Avatar } from "@/components/Photo";
import { getPhotographerBySlug, getPackages, getPortfolio, getReviews, getCategories } from "@/lib/data/public";
import { formatINR, formatDate } from "@/lib/format";
import { imageSrc } from "@/lib/images";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const p = await getPhotographerBySlug(slug);
  if (!p) return { title: "Photographer not found", robots: { index: false } };
  const what = `${p.primary_category_name || "Event"} photographer${p.city ? ` in ${p.city}` : ""}`;
  const desc = `${p.display_name}, ${what.toLowerCase()}. ${p.headline || ""} ${p.min_price ? `Packages from ${formatINR(p.min_price)}.` : ""}`.trim();
  const imgs = await getPortfolio({ photographerId: p.id, limit: 1 });
  const og = imgs[0] ? imageSrc(imgs[0]) : p.avatar_url;
  return {
    title: `${p.display_name} · ${what}`,
    description: desc.slice(0, 160),
    alternates: { canonical: `/photographers/${p.slug}` },
    openGraph: { title: `${p.display_name} · ${what}`, description: desc.slice(0, 200), images: og ? [{ url: og }] : [] },
    robots: p.is_public ? undefined : { index: false },
  };
}

export default async function PhotographerPage({ params }) {
  const { slug } = await params;
  const p = await getPhotographerBySlug(slug);
  if (!p) notFound();
  const [packages, images, reviews, categories] = await Promise.all([
    getPackages(p.id),
    getPortfolio({ photographerId: p.id }),
    getReviews(p.id),
    getCategories(),
  ]);
  const specialties = categories.filter((c) => p.category_slugs?.includes(c.slug));

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    name: p.display_name,
    description: p.headline || undefined,
    areaServed: p.city || undefined,
    priceRange: p.min_price ? `From ₹${p.min_price}` : undefined,
    ...(p.review_count > 0 ? { aggregateRating: { "@type": "AggregateRating", ratingValue: p.avg_rating, reviewCount: p.review_count } } : {}),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <section className="section">
        {p.is_demo && (
          <p className="demo-banner">
            <strong>Demonstration profile.</strong> {p.display_name} is a fictional photographer used to show how Lensbook works.
            The profile picture and portfolio are credited stock photos from Pexels, not this person&rsquo;s work.
          </p>
        )}
        {!p.is_public && <p className="note">This profile is hidden from customers. Only you and admins can see it.</p>}
        <div className="profile-head">
          <Avatar src={p.avatar_url} name={p.display_name} size={128} />
          <div>
            <h1 className="h1">{p.display_name}</h1>
            {p.headline && <p className="lede">{p.headline}</p>}
            <ul className="facts">
              {p.city && <li>{p.city}</li>}
              {p.primary_category_name && <li>{p.primary_category_name}</li>}
              <li>{p.experience_years} year{p.experience_years === 1 ? "" : "s"} experience</li>
              {p.min_price != null && <li>From {formatINR(p.min_price)}</li>}
            </ul>
            <Stars value={p.avg_rating} count={p.review_count} />
            {specialties.length > 0 && (
              <div className="chips static">{specialties.map((c) => <Link key={c.slug} className="chip" href={`/photographers?category=${c.slug}`}>{c.name}</Link>)}</div>
            )}
          </div>
          <div className="profile-cta">
            <Link href={`/book?photographer=${p.slug}`} className="btn primary">Check dates and book</Link>
            {p.avatar_credit && <small className="muted">Profile photo: <a href={p.avatar_source_url} target="_blank" rel="noopener noreferrer">{p.avatar_credit}</a></small>}
          </div>
        </div>
        {p.bio && (
          <div className="bio">
            <h2>About</h2>
            {p.bio.split(/\n{2,}/).map((para, i) => <p key={i}>{para}</p>)}
          </div>
        )}
      </section>

      <section className="section" id="packages">
        <h2>Packages and pricing</h2>
        <PackageTable packages={packages} photographer={p} />
      </section>

      <section className="section" id="portfolio">
        <h2>Portfolio</h2>
        <PortfolioGallery images={images} categories={categories} showPhotographer={false} />
      </section>

      <section className="section" id="reviews">
        <h2>Ratings and reviews</h2>
        {reviews.length === 0 ? (
          <p className="muted">No reviews yet. Reviews can only be left by customers after a completed booking.</p>
        ) : (
          <ul className="reviews">
            {reviews.map((r) => (
              <li key={r.id}>
                <Stars value={r.rating} small />
                {r.comment && <p>{r.comment}</p>}
                <small className="muted">{r.reviewer_name || "Customer"} · verified booking · {formatDate(r.created_at)}{p.is_demo ? " · demo data" : ""}</small>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
