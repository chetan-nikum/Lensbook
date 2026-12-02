"use client";
import ActionForm, { SubmitButton, ConfirmSubmit } from "./ui/ActionForm";
import { savePackage, deletePackage } from "@/lib/actions/photographer";

export default function PackageEditor({ pkg }) {
  const p = pkg || { hours: 4, photographers_on_site: 1, edited_photos: 100, delivery_days: 10, online_gallery: true, is_active: true };
  return (
    <div className="stack">
      <ActionForm action={savePackage} className="stack" resetOnSuccess={!pkg}>
        {pkg && <input type="hidden" name="id" value={pkg.id} />}
        <input type="hidden" name="has_active" value="1" />
        <div className="fields three">
          <label>Name<input name="name" defaultValue={p.name || ""} maxLength={60} required placeholder="e.g. Standard" /></label>
          <label>Price (₹)<input name="price" type="number" min={500} max={10000000} step={100} defaultValue={p.price || ""} required inputMode="numeric" /></label>
          <label>Coverage (hours)<input name="hours" type="number" min={0.5} max={240} step={0.5} defaultValue={p.hours} required /></label>
          <label className="wide">Tagline<input name="tagline" defaultValue={p.tagline || ""} maxLength={140} placeholder="Who is this package for?" /></label>
          <label>Edited photos<input name="edited_photos" type="number" min={0} max={10000} defaultValue={p.edited_photos} /></label>
          <label>Delivery (days)<input name="delivery_days" type="number" min={1} max={365} defaultValue={p.delivery_days} /></label>
          <label>Photographers on site<input name="photographers_on_site" type="number" min={1} max={10} defaultValue={p.photographers_on_site} /></label>
          <label>Printed album<input name="album" defaultValue={p.album || ""} maxLength={80} placeholder="e.g. 30-page album" /></label>
          <label>Highlight video<input name="video" defaultValue={p.video || ""} maxLength={80} placeholder="e.g. 3-minute film" /></label>
        </div>
        <div className="row checks">
          <label className="check"><input type="checkbox" name="online_gallery" defaultChecked={p.online_gallery} /> Online gallery</label>
          <label className="check"><input type="checkbox" name="includes_raw" defaultChecked={p.includes_raw} /> Unedited originals</label>
          <label className="check"><input type="checkbox" name="is_popular" defaultChecked={p.is_popular} /> Mark as &ldquo;Most booked&rdquo;</label>
          <label className="check"><input type="checkbox" name="is_active" defaultChecked={p.is_active} /> Visible to customers</label>
        </div>
        <SubmitButton>{pkg ? "Save package" : "Add package"}</SubmitButton>
      </ActionForm>
      {pkg && (
        <ActionForm action={deletePackage} inline>
          <input type="hidden" name="id" value={pkg.id} />
          <ConfirmSubmit className="btn danger small">Delete package</ConfirmSubmit>
        </ActionForm>
      )}
    </div>
  );
}
