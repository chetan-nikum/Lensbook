import Link from "next/link";
import { redirect } from "next/navigation";
import LoginForm from "./LoginForm";
import { getSession, dashboardPathFor } from "@/lib/auth";

export const metadata = { title: "Sign in", robots: { index: false } };

export default async function LoginPage({ searchParams }) {
  const sp = await searchParams;
  const { user, profile } = await getSession();
  if (user && profile?.status === "active") redirect(dashboardPathFor(profile.role));
  return (
    <section className="auth">
      <h1 className="h1">Sign in</h1>
      <p className="lede">Manage your bookings, payments and notifications.</p>
      {sp?.error === "link" && <p className="alert">That link has expired or was already used. Please try again.</p>}
      {sp?.next && <p className="note">Please sign in to continue.</p>}
      <LoginForm next={sp?.next || ""} />
      <p className="auth-alt">
        <Link className="textlink" href="/forgot-password">Forgot your password?</Link>
        <span>New to Lensbook? <Link className="textlink" href={`/register${sp?.next ? `?next=${encodeURIComponent(sp.next)}` : ""}`}>Create an account</Link></span>
      </p>
    </section>
  );
}
