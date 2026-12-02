"use client";
import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";

// Wraps a server action with pending state and a success/error message.
// Children may be a function receiving the latest state (for field errors).
export default function ActionForm({ action, children, className = "", resetOnSuccess = false, onSuccess, inline = false, ...rest }) {
  const [state, formAction] = useActionState(action, null);
  const ref = useRef(null);

  useEffect(() => {
    if (state?.ok) {
      if (resetOnSuccess) ref.current?.reset();
      onSuccess?.(state);
    }
  }, [state, resetOnSuccess, onSuccess]);

  return (
    <form ref={ref} action={formAction} className={className} noValidate {...rest}>
      {typeof children === "function" ? children(state) : children}
      <FormMessage state={state} inline={inline} />
    </form>
  );
}

export function FormMessage({ state, inline }) {
  if (!state) return null;
  const text = state.ok ? state.message : state.error;
  if (!text) return null;
  return (
    <p className={`${state.ok ? "toast" : "alert"} ${inline ? "inline" : ""}`} role={state.ok ? "status" : "alert"}>
      {text}
    </p>
  );
}

export function SubmitButton({ children, pendingText = "Saving…", className = "btn primary", disabled = false, ...rest }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending || disabled} aria-busy={pending} {...rest}>
      {pending ? pendingText : children}
    </button>
  );
}

// A destructive submit that needs a second click to confirm.
export function ConfirmSubmit({ children, confirmText = "Click again to confirm", className = "btn danger" }) {
  const { pending } = useFormStatus();
  const armed = useRef(false);
  return (
    <button
      type="submit"
      className={className}
      disabled={pending}
      onClick={(e) => {
        if (!armed.current) {
          e.preventDefault();
          armed.current = true;
          e.currentTarget.textContent = confirmText;
          e.currentTarget.classList.add("armed");
          const btn = e.currentTarget;
          setTimeout(() => {
            armed.current = false;
            if (btn.isConnected) {
              btn.textContent = typeof children === "string" ? children : "Confirm";
              btn.classList.remove("armed");
            }
          }, 4000);
        }
      }}
    >
      {pending ? "Working…" : children}
    </button>
  );
}
