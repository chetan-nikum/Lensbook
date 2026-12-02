import Link from "next/link";
import Image from "next/image";
import Stars from "./ui/Stars";
import { formatINR } from "@/lib/format";

export default function PhotographerCard({ p, priority = false }) {
  return (
    <article className="person">
      <Link href={`/photographers/${p.slug}`} className="person-img" aria-label={`${p.display_name}, view profile`}>
        {p.avatar_url ? (
          <Image src={p.avatar_url} alt="" fill sizes="(max-width: 600px) 100vw, 280px" priority={priority} style={{ objectFit: "cover" }} />
        ) : (
          <span className="frame-empty">{p.display_name}</span>
        )}
        {p.is_demo && <span className="demo-tag on-img">Demo profile</span>}
      </Link>
      <div>
        <h3><Link href={`/photographers/${p.slug}`}>{p.display_name}</Link></h3>
        <p>{p.primary_category_name || "Photographer"}{p.city ? ` · ${p.city}` : ""}{p.experience_years ? ` · ${p.experience_years} yrs` : ""}</p>
        <Stars value={p.avg_rating} count={p.review_count} small />
        {p.headline && <p className="muted">{p.headline}</p>}
        {p.min_price != null && <p className="from">From <strong>{formatINR(p.min_price)}</strong></p>}
      </div>
    </article>
  );
}
