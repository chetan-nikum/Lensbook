import Link from "next/link";
import PhotographerCard from "@/components/PhotographerCard";
import Pagination, { pageFrom } from "@/components/ui/Pagination";
import Empty from "@/components/ui/Empty";
import { searchPhotographers, getCategories, getCities } from "@/lib/data/public";
import { formatINR } from "@/lib/format";

export const metadata = {
  title: "Find a photographer",
  description: "Search photographers by city, specialty and budget. Compare ratings, packages and prices, then book online.",
  alternates: { canonical: "/photographers" },
};

const PRICES = [5000, 10000, 20000, 40000, 80000];

export default async function PhotographersPage({ searchParams }) {
  const sp = await searchParams;
  const page = pageFrom(sp);
  const filters = { q: sp.q || "", city: sp.city || "", category: sp.category || "", maxPrice: sp.max || "", sort: sp.sort || "" };

  let result = { rows: [], count: 0, pageSize: 12 }, categories = [], cities = [], failed = false;
  try {
    [result, categories, cities] = await Promise.all([
      searchPhotographers({ ...filters, page }),
      getCategories(),
      getCities(),
    ]);
  } catch {
    failed = true;
  }
  const active = Object.values(filters).some(Boolean);

  return (
    <section className="section">
      <h1 className="h1">Find a photographer</h1>
      <p className="lede">Filter by city, photography category and budget.</p>

      <form className="filters" method="get" role="search">
        <label>Name
          <input name="q" defaultValue={filters.q} placeholder="e.g. Mehak" />
        </label>
        <label>Location
          <select name="city" defaultValue={filters.city}>
            <option value="">Any city</option>
            {cities.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label>Category
          <select name="category" defaultValue={filters.category}>
            <option value="">Any category</option>
            {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select>
        </label>
        <label>Budget
          <select name="max" defaultValue={filters.maxPrice}>
            <option value="">Any budget</option>
            {PRICES.map((p) => <option key={p} value={p}>Packages from {formatINR(p)} or less</option>)}
          </select>
        </label>
        <label>Sort by
          <select name="sort" defaultValue={filters.sort}>
            <option value="">Recommended</option>
            <option value="price">Lowest price</option>
            <option value="rating">Highest rated</option>
            <option value="experience">Most experienced</option>
          </select>
        </label>
        <div className="filter-actions">
          <button className="btn primary" type="submit">Search</button>
          {active && <Link className="textlink" href="/photographers">Clear</Link>}
        </div>
      </form>

      {failed ? (
        <p className="alert">We could not load photographers. Please try again in a moment.</p>
      ) : result.rows.length === 0 ? (
        <Empty title="No photographers match">Try another city or category, or raise your budget.</Empty>
      ) : (
        <>
          <p className="muted small">{result.count} photographer{result.count === 1 ? "" : "s"} found</p>
          <div className="people">
            {result.rows.map((p, i) => <PhotographerCard key={p.id} p={p} priority={i < 3} />)}
          </div>
          <Pagination page={page} pageSize={result.pageSize} count={result.count} basePath="/photographers" params={sp} />
        </>
      )}
    </section>
  );
}
