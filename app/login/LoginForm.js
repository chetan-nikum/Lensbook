"use client";
import ActionForm, { SubmitButton } from "@/components/ui/ActionForm";
import { signIn } from "@/lib/actions/auth";

export default function LoginForm({ next }) {
  return (
    <ActionForm action={signIn} className="card stack">
      {(state) => (
        <>
          <input type="hidden" name="next" value={next} />
          <label>Email
            <input name="email" type="email" autoComplete="email" required defaultValue={state?.email || ""} />
          </label>
          <label>Password
            <input name="password" type="password" autoComplete="current-password" required />
          </label>
          <SubmitButton className="btn primary full" pendingText="Signing in…">Sign in</SubmitButton>
        </>
      )}
    </ActionForm>
  );
}
