import Link from "next/link";
import { redirect } from "next/navigation";
import RegisterForm from "./RegisterForm";
import { getSession, dashboardPathFor } from "@/lib/auth";

export const metadata = { title: "Create an account", description: "Create a Lensbook account to book photographers, or list your photography business." };

export default async function RegisterPage({ searchParams }) {
  const sp = await searchParams;
  const { user, profile } = await getSession();
  if (user && profile) redirect(dashboardPathFor(profile.role));
  return (
    <section className="auth">
      <h1 className="h1">Create an account</h1>
      <p className="lede">Book photographers as a customer, or list your own photography services.</p>
      <RegisterForm defaultRole={sp?.as === "photographer" ? "photographer" : "customer"} />
      <p className="auth-alt"><span>Already have an account? <Link className="textlink" href="/login">Sign in</Link></span></p>
    </section>
  );
}
