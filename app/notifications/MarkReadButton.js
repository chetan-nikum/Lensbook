"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { markNotificationsRead } from "@/lib/actions/account";

export default function MarkReadButton({ ids = null, small = false }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <button
      type="button"
      className={small ? "textlink small" : "btn small"}
      disabled={pending}
      onClick={() => start(async () => { await markNotificationsRead(ids); router.refresh(); })}
    >
      {pending ? "…" : small ? "Mark read" : "Mark all as read"}
    </button>
  );
}
