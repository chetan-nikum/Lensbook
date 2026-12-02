export default function Loading() {
  return (
    <section className="section" aria-busy="true" aria-live="polite">
      <div className="skeleton h" />
      <div className="skeleton" />
      <div className="skeleton" />
      <span className="sr-only">Loading…</span>
    </section>
  );
}
