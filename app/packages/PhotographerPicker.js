"use client";
import { useRouter } from "next/navigation";

export default function PhotographerPicker({ list, value }) {
  const router = useRouter();
  return (
    <label className="picker">Photographer
      <select value={value} onChange={(e) => router.push(`/packages?photographer=${e.target.value}`)}>
        {list.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
      </select>
    </label>
  );
}
