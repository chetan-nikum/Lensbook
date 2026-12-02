"use client";
import ActionForm, { SubmitButton } from "@/components/ui/ActionForm";
import { setAccountStatus } from "@/lib/actions/admin";

export default function AccountStatusForm({ id, status }) {
  return (
    <ActionForm action={setAccountStatus} className="inline-form" inline>
      <input type="hidden" name="id" value={id} />
      <select name="status" defaultValue={status} aria-label="Account status">
        <option value="active">Active</option>
        <option value="suspended">Suspended</option>
        <option value="deactivated">Deactivated</option>
      </select>
      <input name="reason" placeholder="Reason (sent to user)" maxLength={500} aria-label="Reason" />
      <SubmitButton className="btn small" pendingText="…">Apply</SubmitButton>
    </ActionForm>
  );
}
