"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import ThemeToggle from "./ThemeToggle";
import NotificationBell from "./NotificationBell";
import { signOut } from "@/lib/actions/auth";

const LINKS = [
  { href: "/photographers", label: "Photographers" },
  { href: "/portfolio", label: "Portfolio" },
  { href: "/packages", label: "Packages" },
  { href: "/book", label: "Book" },
];

export default function NavClient({ user, unread }) {
  const path = usePathname() || "/";
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);

  const isActive = (href) => path === href || path.startsWith(href + "/");
  return (
    <header className="nav">
      <Link href="/" className="brand">Lensbook</Link>
      <button className="menu-btn" aria-expanded={open} aria-controls="main-menu" onClick={() => setOpen((o) => !o)}>
        <span className="sr-only">Menu</span>
        <span className="burger" aria-hidden="true" />
      </button>
      <div id="main-menu" className={`nav-menu ${open ? "open" : ""}`}>
        <nav aria-label="Main">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className={isActive(l.href) ? "active" : ""}>{l.label}</Link>
          ))}
        </nav>
        <div className="nav-tools">
          <ThemeToggle />
          {user ? (
            <>
              <NotificationBell userId={user.id} initial={unread} />
              <Link href={user.dashboard} className={`btn small ${path.startsWith("/dashboard") || path.startsWith("/admin") ? "primary" : ""}`}>
                {user.role === "admin" ? "Admin" : "Dashboard"}
              </Link>
              <details className="dropdown">
                <summary aria-label="Account menu">{(user.name || "Me").split(" ")[0]}</summary>
                <div className="dropdown-menu" role="menu">
                  <Link href="/account" role="menuitem">Account settings</Link>
                  <Link href="/notifications" role="menuitem">Notifications</Link>
                  <form action={signOut}>
                    <button type="submit" role="menuitem">Sign out</button>
                  </form>
                </div>
              </details>
            </>
          ) : (
            <>
              <Link href="/login" className="navlink">Sign in</Link>
              <Link href="/register" className="btn small primary">Create account</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
