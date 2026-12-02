import Link from "next/link";
export default function NotFound() {
  return (
    <section className="section narrow">
      <h1 className="h1">Photographer not found</h1>
      <p className="lede">This profile does not exist or is no longer listed.</p>
      <Link className="btn primary" href="/photographers">Browse photographers</Link>
    </section>
  );
}
