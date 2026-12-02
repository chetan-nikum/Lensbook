"use client";
import ActionForm, { SubmitButton } from "./ui/ActionForm";
import { updatePhotographerProfile } from "@/lib/actions/photographer";

export default function PhotographerProfileForm({ ph, categories, selected }) {
  return (
    <ActionForm action={updatePhotographerProfile} className="stack">
      <div className="fields">
        <label>Display name<input name="display_name" defaultValue={ph.display_name} maxLength={80} required /></label>
        <label>Location (city)<input name="city" defaultValue={ph.city || ""} maxLength={80} placeholder="e.g. Ludhiana" /></label>
        <label>Main specialty
          <select name="primary_category_id" defaultValue={ph.primary_category_id || ""}>
            <option value="">Choose…</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label>Years of experience<input name="experience_years" type="number" min={0} max={60} defaultValue={ph.experience_years} /></label>
        <label className="wide">Headline<input name="headline" defaultValue={ph.headline || ""} maxLength={140} placeholder="One line about your style" /></label>
        <label className="wide">Biography<textarea name="bio" rows={6} defaultValue={ph.bio || ""} maxLength={2000} placeholder="Your experience, how you work, what customers can expect." /></label>
      </div>
      <fieldset>
        <legend className="label">Also shoots</legend>
        <div className="row checks">
          {categories.map((c) => (
            <label key={c.id} className="check"><input type="checkbox" name="categories" value={c.id} defaultChecked={selected.includes(c.id)} /> {c.name}</label>
          ))}
        </div>
      </fieldset>
      <label className="check publish">
        <input type="checkbox" name="is_public" defaultChecked={ph.is_public} />
        <span><strong>Publish my profile</strong><small className="muted">Customers can find and book you. Needs at least one active package.</small></span>
      </label>
      <SubmitButton>Save profile</SubmitButton>
    </ActionForm>
  );
}
