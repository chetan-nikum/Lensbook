export const ADVANCE_PERCENT = 30;

export const BOOKING_STATUSES = ["pending", "confirmed", "rejected", "completed", "cancelled"];

export const STATUS_LABEL = {
  pending: "Pending",
  confirmed: "Confirmed",
  rejected: "Rejected",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const REFUND_LABEL = { none: "", pending: "Refund pending", partial: "Partly refunded", refunded: "Refunded" };

export const CUSTOMER_METHODS = ["UPI", "Card", "Net banking"];
export const MANUAL_METHODS = ["Cash", "UPI", "Bank transfer", "Card", "Net banking", "Other"];

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const PORTFOLIO_MAX_BYTES = 5 * 1024 * 1024;
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;

export const PAGE_SIZE = 12;

export const FEATURE_ROWS = [
  { key: "hours", label: "Coverage" },
  { key: "photographers_on_site", label: "Photographers on site" },
  { key: "edited_photos", label: "Edited photos" },
  { key: "delivery_days", label: "Delivery time" },
  { key: "online_gallery", label: "Online gallery" },
  { key: "album", label: "Printed album" },
  { key: "video", label: "Highlight video" },
  { key: "includes_raw", label: "Unedited originals" },
];
