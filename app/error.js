"use client";
import Link from "next/link";

export default function Error({ error, reset }) {
  const config = /Supabase is not configured/.test(error?.message || "");
  return (
    <section className="section narrow">
      <h1 className="h1">Something went wrong</h1>
      {config ? (
        <p className="alert">Lensbook cannot reach its database because Supabase is not configured. Add the variables from <code>.env.example</code> to <code>.env.local</code> and restart the server.</p>
      ) : (
        <p className="lede">We could not load this page. This is usually temporary, so please try again.</p>
      )}
      <div className="row">
        <button className="btn primary" onClick={() => reset()}>Try again</button>
        <Link className="btn" href="/">Go home</Link>
      </div>
    </section>
  );
}
