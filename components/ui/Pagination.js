import Link from "next/link";

// Server-rendered pager that keeps the current query string.
export default function Pagination({ page, pageSize, count, basePath, params = {} }) {
  const pages = Math.max(1, Math.ceil(count / pageSize));
  if (pages <= 1) return null;
  const href = (p) => {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => v != null && v !== "" && k !== "page" && sp.set(k, v));
    if (p > 1) sp.set("page", String(p));
    const qs = sp.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };
  return (
    <nav className="pager" aria-label="Pagination">
      {page > 1 ? <Link className="btn small" href={href(page - 1)}>Previous</Link> : <span className="btn small" aria-disabled="true">Previous</span>}
      <span className="muted">Page {page} of {pages}</span>
      {page < pages ? <Link className="btn small" href={href(page + 1)}>Next</Link> : <span className="btn small" aria-disabled="true">Next</span>}
    </nav>
  );
}

export function pageFrom(searchParams) {
  const n = Number.parseInt(searchParams?.page ?? "1", 10);
  return Number.isFinite(n) && n > 0 && n < 10000 ? n : 1;
}
