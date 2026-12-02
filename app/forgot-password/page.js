import Link from "next/link";
import ForgotForm from "./ForgotForm";

export const metadata = { title: "Reset your password", robots: { index: false } };

export default function ForgotPage() {
  return (
    <section className="auth">
      <h1 className="h1">Reset your password</h1>
      <p className="lede">Enter the email you signed up with and we will send you a reset link.</p>
      <ForgotForm />
      <p className="auth-alt"><Link className="textlink" href="/login">Back to sign in</Link></p>
    </section>
  );
}
