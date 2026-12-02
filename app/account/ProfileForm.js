"use client";
import ActionForm, { SubmitButton } from "@/components/ui/ActionForm";
import { updateProfile } from "@/lib/actions/account";

export default function ProfileForm({ profile, disabled }) {
  return (
    <ActionForm action={updateProfile} className="stack">
      <fieldset disabled={disabled} className="fields">
        <label>Full name
          <input name="full_name" defaultValue={profile.full_name} autoComplete="name" required />
        </label>
        <label>Phone
          <input name="phone" defaultValue={profile.phone || ""} inputMode="tel" autoComplete="tel" />
        </label>
        <label>City
          <input name="city" defaultValue={profile.city || ""} autoComplete="address-level2" />
        </label>
        <label>Email
          <input value={profile.email || ""} disabled readOnly />
        </label>
      </fieldset>
      {!disabled && <SubmitButton>Save profile</SubmitButton>}
    </ActionForm>
  );
}
