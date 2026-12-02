import { requireUser } from "@/lib/auth";
import ProfileForm from "./ProfileForm";
import PasswordForm from "@/components/PasswordForm";
import AvatarUpload from "@/components/AvatarUpload";
import Link from "next/link";
import { dashboardPathFor } from "@/lib/auth";

export const metadata = { title: "Account settings", robots: { index: false } };

export default async function AccountPage() {
  const { user, profile } = await requireUser("/account");
  const inactive = profile.status !== "active";
  return (
    <section className="section narrow">
      <h1 className="h1">Account settings</h1>
      {inactive ? (
        <div className="alert">
          <strong>Your account is {profile.status}.</strong> You can sign in, but bookings, payments and profile changes are turned off.
          Please contact the Lensbook team if you think this is a mistake.
        </div>
      ) : (
        <p className="lede">Signed in as {user.email} · <span className="role-tag">{profile.role}</span> · <Link className="textlink" href={dashboardPathFor(profile.role)}>Go to dashboard</Link></p>
      )}
      <div className="panel stack">
        <h2>Profile</h2>
        {!inactive && <AvatarUpload userId={user.id} current={profile.avatar_url} name={profile.full_name} photographer={profile.role === "photographer"} />}
        <ProfileForm profile={profile} disabled={inactive} />
      </div>
      {!inactive && (
        <div className="panel stack">
          <h2>Change password</h2>
          <PasswordForm stay />
        </div>
      )}
    </section>
  );
}
