import Link from "next/link";
export default function NotFound() {
  return (
    <section className="section narrow">
      <h1 className="h1">Page not found</h1>
      <p className="lede">The page you are looking for does not exist or has moved.</p>
      <div className="row"><Link className="btn primary" href="/">Go home</Link><Link className="btn" href="/photographers">Browse photographers</Link></div>
    </section>
  );
}
