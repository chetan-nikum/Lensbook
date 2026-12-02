import Link from "next/link";
import { requireRole } from "@/lib/auth";
import Photo, { Credit } from "@/components/Photo";
import Stars from "@/components/ui/Stars";
import ToggleForm from "@/components/admin/ToggleForm";
import { setImagePublic, setReviewHidden } from "@/lib/actions/admin";
import { formatDate } from "@/lib/format";

export default async function AdminContent() {
  const { supabase } = await requireRole(["admin"], "/admin/content");
  const [{ data: reviews }, { data: images }] = await Promise.all([
    supabase.from("reviews").select("*, photographer:photographers(display_name, slug)").order("created_at", { ascending: false }).limit(50),
    supabase.from("portfolio_images").select("*, photographer:photographers(display_name, slug)").order("created_at", { ascending: false }).limit(60),
  ]);
  return (
    <>
      <h1 className="h1">Reviews &amp; photos</h1>
      <h2>Latest reviews</h2>
      {(reviews ?? []).length === 0 ? <p className="muted">No reviews yet.</p> : (
        <ul className="reviews">
          {reviews.map((r) => (
            <li key={r.id} className={r.is_hidden ? "dim" : ""}>
              <Stars value={r.rating} small /> for <Link className="textlink" href={`/photographers/${r.photographer?.slug}`}>{r.photographer?.display_name}</Link>
              {r.comment && <p>{r.comment}</p>}
              <small className="muted">{r.reviewer_name || "Customer"} · {formatDate(r.created_at)}{r.is_hidden ? " · hidden" : ""}</small>{" "}
              <ToggleForm action={setReviewHidden} id={r.id} field="hidden" value={!r.is_hidden} label={r.is_hidden ? "Show" : "Hide"} />
            </li>
          ))}
        </ul>
      )}
      <h2>Latest portfolio photos</h2>
      <div className="manage-grid">
        {(images ?? []).map((img) => (
          <div key={img.id} className={`manage-item panel ${img.is_public ? "" : "dim"}`}>
            <Photo img={img} ratio="4/3" sizes="240px" />
            <p className="small"><strong>{img.caption || "Untitled"}</strong><br /><Link className="textlink" href={`/photographers/${img.photographer?.slug}`}>{img.photographer?.display_name}</Link></p>
            <Credit img={img} />
            <ToggleForm action={setImagePublic} id={img.id} field="public" value={!img.is_public} label={img.is_public ? "Hide photo" : "Show photo"} />
          </div>
        ))}
      </div>
    </>
  );
}
