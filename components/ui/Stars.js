export default function Stars({ value, count, small }) {
  if (value == null) return <span className={`muted ${small ? "small" : ""}`}>No reviews yet</span>;
  const v = Number(value);
  return (
    <span className={`stars ${small ? "small" : ""}`} aria-label={`Rated ${v} out of 5${count != null ? ` from ${count} reviews` : ""}`}>
      <span className="stars-bar" style={{ "--pct": `${(v / 5) * 100}%` }} aria-hidden="true">★★★★★</span>
      <span>{v.toFixed(1)}{count != null && <span className="muted"> ({count})</span>}</span>
    </span>
  );
}
