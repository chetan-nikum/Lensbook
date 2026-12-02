"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

// Sidebar layout shared by the three dashboards. Becomes a scrollable tab row on small screens.
export default function DashShell({ title, subtitle, links, children }) {
  const path = usePathname() || "";
  const active = (href, exact) => (exact ? path === href : path === href || path.startsWith(href + "/"));
  return (
    <div className="dash">
      <aside className="dash-side">
        <div className="dash-who">
          <strong>{title}</strong>
          {subtitle && <span className="muted small">{subtitle}</span>}
        </div>
        <nav aria-label="Dashboard">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className={active(l.href, l.exact) ? "on" : ""} aria-current={active(l.href, l.exact) ? "page" : undefined}>
              {l.label}
              {l.badge ? <span className="count">{l.badge}</span> : null}
            </Link>
          ))}
        </nav>
      </aside>
      <div className="dash-main">{children}</div>
    </div>
  );
}
