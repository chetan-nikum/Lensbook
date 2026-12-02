import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import Pagination, { pageFrom } from "@/components/ui/Pagination";
import Empty from "@/components/ui/Empty";
import MarkReadButton from "./MarkReadButton";

export const metadata = { title: "Notifications", robots: { index: false } };
const SIZE = 20;

export default async function NotificationsPage({ searchParams }) {
  const sp = await searchParams;
  const page = pageFrom(sp);
  const { supabase } = await requireUser("/notifications");
  const from = (page - 1) * SIZE;
  const { data, count, error } = await supabase
    .from("notifications")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, from + SIZE - 1);
  const rows = data ?? [];
  const unread = rows.filter((n) => !n.read_at).length;

  return (
    <section className="section narrow">
      <div className="head-row">
        <h1 className="h1">Notifications</h1>
        {unread > 0 && <MarkReadButton />}
      </div>
      {error && <p className="alert">We could not load your notifications. Please refresh the page.</p>}
      {rows.length === 0 ? (
        <Empty title="You are all caught up">New booking requests, status changes and payment updates will appear here.</Empty>
      ) : (
        <ul className="notes">
          {rows.map((n) => (
            <li key={n.id} className={n.read_at ? "" : "unread"}>
              <div>
                <strong>{n.link ? <Link href={n.link}>{n.title}</Link> : n.title}</strong>
                {n.body && <p>{n.body}</p>}
              </div>
              <time className="muted small" dateTime={n.created_at}>{formatDateTime(n.created_at)}</time>
              {!n.read_at && <MarkReadButton ids={[n.id]} small />}
            </li>
          ))}
        </ul>
      )}
      <Pagination page={page} pageSize={SIZE} count={count ?? 0} basePath="/notifications" params={sp} />
    </section>
  );
}
