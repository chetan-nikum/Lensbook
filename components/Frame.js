// A stand-in "photograph" drawn with CSS. Replace with <Image> and real files from /public later.
const HUES = [212, 24, 342, 150, 44, 262];

export default function Frame({ seed = 0, ratio = "4/5", label, number, className = "" }) {
  const h = HUES[seed % HUES.length];
  const x = ((seed * 37) % 50) + 25;
  const y = ((seed * 53) % 30) + 15;
  const bg = [
    `radial-gradient(circle at ${x}% ${y}%, hsl(${h} 75% 78%) 0, transparent 34%)`,
    `radial-gradient(ellipse at ${100 - x}% 105%, hsl(${h + 25} 40% 14%) 0, transparent 52%)`,
    `linear-gradient(165deg, hsl(${h} 38% 24%), hsl(${h + 18} 48% 58%))`,
  ].join(",");
  return (
    <div className={`frame ${className}`} style={{ aspectRatio: ratio, background: bg }} role="img" aria-label={label || "Sample photograph"}>
      <span className="frame-fig" style={{ left: `${x - 10}%` }} />
      {number != null && <span className="frame-no">{number}</span>}
    </div>
  );
}
