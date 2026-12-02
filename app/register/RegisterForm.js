"use client";
import { useState } from "react";
import ActionForm, { SubmitButton } from "@/components/ui/ActionForm";
import { signUp } from "@/lib/actions/auth";

export default function RegisterForm({ defaultRole }) {
  const [role, setRole] = useState(defaultRole);
  return (
    <ActionForm action={signUp} className="card stack">
      {(state) =>
        state?.sent ? null : (
          <>
            <fieldset className="role-pick">
              <legend className="label">I want to</legend>
              <label className={`option ${role === "customer" ? "on" : ""}`}>
                <input type="radio" name="role" value="customer" checked={role === "customer"} onChange={() => setRole("customer")} />
                <strong>Book a photographer</strong>
                <small>Customer account</small>
              </label>
              <label className={`option ${role === "photographer" ? "on" : ""}`}>
                <input type="radio" name="role" value="photographer" checked={role === "photographer"} onChange={() => setRole("photographer")} />
                <strong>Offer my services</strong>
                <small>Photographer account</small>
              </label>
            </fieldset>
            <label>Full name
              <input name="full_name" autoComplete="name" required defaultValue={state?.full_name || ""} />
            </label>
            <label>Email
              <input name="email" type="email" autoComplete="email" required defaultValue={state?.email || ""} />
            </label>
            <div className="fields">
              <label>Password
                <input name="password" type="password" autoComplete="new-password" minLength={8} required />
                <small className="muted">8+ characters, letters and numbers.</small>
              </label>
              <label>Confirm password
                <input name="confirm" type="password" autoComplete="new-password" required />
              </label>
            </div>
            <SubmitButton className="btn primary full" pendingText="Creating account…">Create account</SubmitButton>
          </>
        )
      }
    </ActionForm>
  );
}
