"use client";
import ActionForm, { SubmitButton, ConfirmSubmit } from "@/components/ui/ActionForm";
import { saveCategory, deleteCategory } from "@/lib/actions/admin";

export default function CategoryForm({ c }) {
  return (
    <div className={c ? "panel cat-row" : ""}>
      <ActionForm action={saveCategory} className="inline-form wrap" inline resetOnSuccess={!c}>
        {c && <input type="hidden" name="id" value={c.id} />}
        <label>Name<input name="name" defaultValue={c?.name || ""} maxLength={40} required /></label>
        <label>Slug<input name="slug" defaultValue={c?.slug || ""} maxLength={40} placeholder="auto" /></label>
        <label>Order<input name="sort" type="number" min={0} max={999} defaultValue={c?.sort ?? 10} /></label>
        <label className="check"><input type="checkbox" name="is_active" defaultChecked={c ? c.is_active : true} /> Active</label>
        <SubmitButton className="btn small">{c ? "Save" : "Add"}</SubmitButton>
      </ActionForm>
      {c && (
        <ActionForm action={deleteCategory} inline>
          <input type="hidden" name="id" value={c.id} />
          <ConfirmSubmit className="btn danger small">Delete</ConfirmSubmit>
        </ActionForm>
      )}
    </div>
  );
}
