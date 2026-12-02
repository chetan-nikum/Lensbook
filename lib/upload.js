// Client-side checks before anything is uploaded. Storage bucket limits and
// policies enforce the same rules on the server side.
import { IMAGE_TYPES } from "./constants";

const EXT = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

async function sniff(file) {
  const b = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return "image/webp";
  return null;
}

export async function checkImage(file, maxBytes) {
  if (!file) return { error: "Choose a photo to upload." };
  if (!IMAGE_TYPES.includes(file.type)) return { error: `${file.name}: only JPG, PNG or WebP photos are allowed.` };
  if (file.size > maxBytes) return { error: `${file.name} is ${(file.size / 1048576).toFixed(1)} MB. The limit is ${Math.round(maxBytes / 1048576)} MB.` };
  const real = await sniff(file);
  if (!real || real !== file.type) return { error: `${file.name} does not look like a valid ${EXT[file.type]?.toUpperCase()} image.` };
  const dims = await new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { resolve({ width: img.naturalWidth, height: img.naturalHeight }); URL.revokeObjectURL(url); };
    img.onerror = () => { resolve(null); URL.revokeObjectURL(url); };
    img.src = url;
  });
  if (!dims) return { error: `${file.name} could not be read as an image.` };
  if (dims.width < 400 || dims.height < 400) return { error: `${file.name} is too small (${dims.width}×${dims.height}). Use at least 400 px on each side.` };
  return { ext: EXT[file.type], ...dims };
}

export function uploadErrorMessage(error) {
  const m = String(error?.message || error || "");
  if (/exceeded|too large|maximum allowed size/i.test(m)) return "That file is larger than the upload limit.";
  if (/mime|type/i.test(m)) return "That file type is not allowed. Use JPG, PNG or WebP.";
  if (/row-level security|unauthori|not allowed|403/i.test(m)) return "You do not have permission to upload here. Try signing in again.";
  if (/fetch|network/i.test(m)) return "Upload failed because of a network problem. Please try again.";
  return "Upload failed. Please try again.";
}
