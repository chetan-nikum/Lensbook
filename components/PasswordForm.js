"use client";
import ActionForm, { SubmitButton } from "@/components/ui/ActionForm";
import { updatePassword } from "@/lib/actions/auth";

export default function PasswordForm({ stay = false }) {
  return (
    <ActionForm action={updatePassword} className="card stack" resetOnSuccess>
      {stay && <input type="hidden" name="stay" value="1" />}
      <div className="fields">
        <label>New password
          <input name="password" type="password" autoComplete="new-password" minLength={8} required />
        </label>
        <label>Confirm new password
          <input name="confirm" type="password" autoComplete="new-password" required />
        </label>
      </div>
      <SubmitButton className="btn primary" pendingText="Updating…">Update password</SubmitButton>
    </ActionForm>
  );
}
