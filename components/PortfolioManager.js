"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Photo, { Credit } from "./Photo";
import ActionForm, { SubmitButton, ConfirmSubmit } from "./ui/ActionForm";
import { createClient } from "@/lib/supabase/client";
import { checkImage, uploadErrorMessage } from "@/lib/upload";
import { PORTFOLIO_MAX_BYTES } from "@/lib/constants";
import { registerPortfolioImage, updatePortfolioImage, deletePortfolioImage } from "@/lib/actions/photographer";

export default function PortfolioManager({ photographerId, images, categories, defaultCategory }) {
  const [category, setCategory] = useState(defaultCategory || categories[0]?.id || "");
  const [caption, setCaption] = useState("");
  const [log, setLog] = useState([]);
  const [busy, setBusy] = useState(false);
  const input = useRef(null);
  const router = useRouter();

  async function upload(files) {
    if (!files?.length) return;
    setBusy(true);
    const supabase = createClient();
    const out = [];
    for (const file of Array.from(files).slice(0, 10)) {
      const check = await checkImage(file, PORTFOLIO_MAX_BYTES);
      if (check.error) { out.push({ ok: false, text: check.error }); continue; }
      const path = `${photographerId}/${crypto.randomUUID()}.${check.ext}`;
      const { error } = await supabase.storage.from("portfolio").upload(path, file, { contentType: file.type, cacheControl: "31536000", upsert: false });
      if (error) { out.push({ ok: false, text: `${file.name}: ${uploadErrorMessage(error)}` }); continue; }
      const res = await registerPortfolioImage({ path, caption: caption || file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "), categoryId: category, width: check.width, height: check.height });
      out.push({ ok: res.ok, text: res.ok ? `${file.name} uploaded.` : `${file.name}: ${res.error}` });
    }
    setLog(out);
    setBusy(false);
    setCaption("");
    if (input.current) input.current.value = "";
    router.refresh();
  }

  return (
    <div className="stack">
      <div
        className={`dropzone ${busy ? "busy" : ""}`}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); if (!busy) upload(e.dataTransfer.files); }}
      >
        <div className="fields">
          <label>Category
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label>Caption (optional)
            <input value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={200} placeholder="Defaults to the file name" />
          </label>
        </div>
        <p className="muted">Drag photos here, or</p>
        <button type="button" className="btn primary" onClick={() => input.current?.click()} disabled={busy}>{busy ? "Uploading…" : "Choose photos"}</button>
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => upload(e.target.files)} />
        {log.length > 0 && (
          <ul className="upload-log">
            {log.map((l, i) => <li key={i} className={l.ok ? "ok" : "bad"}>{l.text}</li>)}
          </ul>
        )}
      </div>

      {images.length === 0 ? (
        <p className="empty">No photos yet. Upload 4–6 of your best images to get started.</p>
      ) : (
        <div className="manage-grid">
          {images.map((img) => (
            <div key={img.id} className="manage-item panel">
              <Photo img={img} ratio="4/3" sizes="300px" />
              {!img.is_public && <span className="status s-cancelled">Hidden by admin</span>}
              <Credit img={img} />
              <ActionForm action={updatePortfolioImage} className="stack-sm">
                <input type="hidden" name="id" value={img.id} />
                <label>Caption<input name="caption" defaultValue={img.caption} maxLength={200} /></label>
                <div className="fields">
                  <label>Category
                    <select name="category_id" defaultValue={img.category_id || ""}>
                      <option value="">None</option>
                      {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </label>
                  <label>Order<input name="sort" type="number" min={0} max={9999} defaultValue={img.sort} /></label>
                </div>
                <SubmitButton className="btn small">Save</SubmitButton>
              </ActionForm>
              <ActionForm action={deletePortfolioImage} inline>
                <input type="hidden" name="id" value={img.id} />
                <ConfirmSubmit className="btn danger small">Delete photo</ConfirmSubmit>
              </ActionForm>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
