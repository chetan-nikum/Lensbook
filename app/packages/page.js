import Link from "next/link";
import PackageTable from "@/components/PackageTable";
import PhotographerPicker from "./PhotographerPicker";
import { searchPhotographers, getPackages } from "@/lib/data/public";
import { ADVANCE_PERCENT } from "@/lib/constants";

export const metadata = {
  title: "Compare packages",
  description: "Compare photography packages side by side: coverage hours, edited photos, delivery time, albums and video.",
  alternates: { canonical: "/packages" },
};

export default async function PackagesPage({ searchParams }) {
  const sp = await searchParams;
  let list = [], current = null, packages = [], failed = false;
  try {
    ({ rows: list } = await searchPhotographers({ pageSize: 100 }));
    current = list.find((p) => p.slug === sp.photographer) || list[0] || null;
    packages = current ? await getPackages(current.id) : [];
  } catch {
    failed = true;
  }
  return (
    <section className="section">
      <h1 className="h1">Compare packages</h1>
      <p className="lede">
        Each photographer sets their own packages. Pay {ADVANCE_PERCENT}% to hold your date and the rest after the event.
      </p>
      {failed && <p className="alert">We could not load packages. Please try again.</p>}
      {current && (
        <>
          <PhotographerPicker list={list.map((p) => ({ slug: p.slug, name: `${p.display_name} · ${p.primary_category_name || ""}${p.city ? `, ${p.city}` : ""}` }))} value={current.slug} />
          <p className="muted">
            Showing packages from <Link className="textlink" href={`/photographers/${current.slug}`}>{current.display_name}</Link>
            {current.is_demo ? " (demo profile)" : ""}.
          </p>
          <PackageTable packages={packages} photographer={current} />
        </>
      )}
    </section>
  );
}
