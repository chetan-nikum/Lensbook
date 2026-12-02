"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { checkImage, uploadErrorMessage } from "@/lib/upload";
import { AVATAR_MAX_BYTES } from "@/lib/constants";
import { setProfileAvatar } from "@/lib/actions/account";
import { setPhotographerAvatar } from "@/lib/actions/photographer";
import { Avatar } from "./Photo";

export default function AvatarUpload({ userId, current, name, photographer = false }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const input = useRef(null);
  const router = useRouter();

  async function onPick(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setMsg(null);
    const check = await checkImage(file, AVATAR_MAX_BYTES);
    if (check.error) return setMsg({ ok: false, text: check.error });
    setBusy(true);
    const supabase = createClient();
    const path = `${userId}/${crypto.randomUUID()}.${check.ext}`;
    const { error } = await supabase.storage.from("avatars").upload(path, file, { contentType: file.type, upsert: false });
    if (error) {
      setBusy(false);
      return setMsg({ ok: false, text: uploadErrorMessage(error) });
    }
    const res = photographer ? await setPhotographerAvatar(path) : await setProfileAvatar(path);
    setBusy(false);
    setMsg({ ok: res.ok, text: res.ok ? res.message : res.error });
    if (res.ok) router.refresh();
  }

  return (
    <div className="avatar-upload">
      <Avatar src={current} name={name} size={88} />
      <div className="stack-sm">
        <button type="button" className="btn small" onClick={() => input.current?.click()} disabled={busy}>
          {busy ? "Uploading…" : current ? "Change photo" : "Upload photo"}
        </button>
        <small className="muted">JPG, PNG or WebP, up to 2 MB.</small>
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={onPick} />
        {msg && <p className={msg.ok ? "toast inline" : "alert inline"} role="status">{msg.text}</p>}
      </div>
    </div>
  );
}
