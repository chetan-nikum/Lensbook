"use client";
import ActionForm, { SubmitButton } from "@/components/ui/ActionForm";

// Small one-button form for admin on/off switches.
export default function ToggleForm({ action, id, field, value, label, className = "btn small" }) {
  return (
    <ActionForm action={action} inline className="inline-form">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name={field} value={String(value)} />
      <SubmitButton className={className} pendingText="…">{label}</SubmitButton>
    </ActionForm>
  );
}
