import Image from "next/image";
import { imageSrc, ratioOf } from "@/lib/images";

// A portfolio photograph. Fills its box at the image's own aspect ratio.
export default function Photo({ img, sizes = "(max-width: 700px) 100vw, 33vw", priority = false, ratio, className = "", alt }) {
  const src = imageSrc(img);
  return (
    <div className={`frame ${className}`} style={{ aspectRatio: ratio || ratioOf(img) }}>
      {src ? (
        <Image src={src} alt={alt ?? img.caption ?? "Portfolio photograph"} fill sizes={sizes} priority={priority} style={{ objectFit: "cover" }} />
      ) : (
        <span className="frame-empty">No image</span>
      )}
    </div>
  );
}

export function Credit({ img }) {
  if (!img?.is_demo && !img?.credit_url) return null;
  return (
    <span className="credit">
      {img.is_demo && <span className="demo-tag">Demo</span>}
      Photo{img.credit_name ? ` by ${img.credit_name}` : ""} via{" "}
      <a href={img.credit_url || "https://www.pexels.com"} target="_blank" rel="noopener noreferrer">Pexels</a>
    </span>
  );
}

export function Avatar({ src, name, size = 64 }) {
  const initials = (name || "?").split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  return src ? (
    <span className="avatar" style={{ width: size, height: size }}>
      <Image src={src} alt="" fill sizes={`${size * 2}px`} style={{ objectFit: "cover" }} />
    </span>
  ) : (
    <span className="avatar avatar-initials" style={{ width: size, height: size, fontSize: size / 2.6 }} aria-hidden="true">{initials}</span>
  );
}
