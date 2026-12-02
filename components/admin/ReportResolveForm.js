"use client";
import ActionForm, { SubmitButton } from "@/components/ui/ActionForm";
import { resolveReport } from "@/lib/actions/admin";

export default function ReportResolveForm({ id, status }) {
  return (
    <ActionForm action={resolveReport} className="inline-form wrap" inline>
      <input type="hidden" name="id" value={id} />
      <select name="status" defaultValue={status === "open" ? "resolved" : "open"} aria-label="New status">
        <option value="resolved">Resolved</option>
        <option value="dismissed">Dismissed</option>
        <option value="open">Reopen</option>
      </select>
      <input name="note" placeholder="Internal note" maxLength={500} aria-label="Note" />
      <SubmitButton className="btn small">Update</SubmitButton>
    </ActionForm>
  );
}
