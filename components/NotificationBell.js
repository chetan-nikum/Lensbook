"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

// Unread badge. Updates live through Supabase Realtime, with a slow poll as a fallback.
export default function NotificationBell({ userId, initial = 0 }) {
  const [count, setCount] = useState(initial);
  useEffect(() => setCount(initial), [initial]);

  useEffect(() => {
    let supabase;
    try { supabase = createClient(); } catch { return; }
    const refresh = async () => {
      const { count: c } = await supabase.from("notifications").select("id", { count: "exact", head: true }).is("read_at", null);
      if (typeof c === "number") setCount(c);
    };
    const channel = supabase
      .channel(`notifications:${userId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` }, refresh)
      .subscribe();
    const timer = setInterval(refresh, 60000);
    return () => {
      clearInterval(timer);
      supabase.removeChannel(channel);
    };
  }, [userId]);

  return (
    <Link href="/notifications" className="bell" aria-label={`Notifications${count ? `, ${count} unread` : ""}`}>
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <path fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15L6 16Z" />
        <path fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" d="M10 20.5a2.2 2.2 0 0 0 4 0" />
      </svg>
      {count > 0 && <span className="bell-n">{count > 99 ? "99+" : count}</span>}
    </Link>
  );
}
