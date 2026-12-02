"use client";
import ActionForm, { SubmitButton } from "@/components/ui/ActionForm";
import { requestPasswordReset } from "@/lib/actions/auth";

export default function ForgotForm() {
  return (
    <ActionForm action={requestPasswordReset} className="card stack">
      {(state) => (
        <>
          <label>Email
            <input name="email" type="email" autoComplete="email" required defaultValue={state?.email || ""} />
          </label>
          <SubmitButton className="btn primary full" pendingText="Sending…">Send reset link</SubmitButton>
        </>
      )}
    </ActionForm>
  );
}
