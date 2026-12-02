// Builds display URLs for portfolio images and avatars.
const base = () => (process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/$/, "");

export function storageUrl(bucket, path) {
  if (!path) return null;
  return `${base()}/storage/v1/object/public/${bucket}/${path.split("/").map(encodeURIComponent).join("/")}`;
}

export function imageSrc(img) {
  if (!img) return null;
  return img.storage_path ? storageUrl("portfolio", img.storage_path) : img.external_url;
}

export function ratioOf(img, fallback = "4/5") {
  return img?.width && img?.height ? `${img.width}/${img.height}` : fallback;
}
