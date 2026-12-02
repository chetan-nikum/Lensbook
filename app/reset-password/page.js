import Link from "next/link";
import { getSession } from "@/lib/auth";
import PasswordForm from "@/components/PasswordForm";

export const metadata = { title: "Choose a new password", robots: { index: false } };

export default async function ResetPage() {
  const { user } = await getSession();
  return (
    <section className="auth">
      <h1 className="h1">Choose a new password</h1>
      {user ? (
        <PasswordForm />
      ) : (
        <p className="alert">This reset link has expired or was already used. <Link className="textlink" href="/forgot-password">Request a new one</Link>.</p>
      )}
    </section>
  );
}
