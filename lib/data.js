export const EVENT_TYPES = ["Wedding", "Birthday", "Corporate", "Concert", "Portrait", "Festival"];

export const PHOTOGRAPHERS = [
  { id: "p1", name: "Aarav Sandhu", city: "Ludhiana", specialty: "Wedding", rate: 0, bio: "Candid wedding stories, shot mostly in natural light." },
  { id: "p2", name: "Mehak Kaur", city: "Chandigarh", specialty: "Portrait", rate: 0, bio: "Portraits and family sessions with a calm, unposed feel." },
  { id: "p3", name: "Kabir Malhotra", city: "Amritsar", specialty: "Concert", rate: 0, bio: "Fast, low-light work for concerts, clubs and stage shows." },
  { id: "p4", name: "Simran Gill", city: "Jalandhar", specialty: "Birthday", rate: 0, bio: "Birthdays, baby showers and house parties." },
  { id: "p5", name: "Raghav Bedi", city: "Ludhiana", specialty: "Corporate", rate: 0, bio: "Conferences, launches and team events." },
  { id: "p6", name: "Tanya Arora", city: "Patiala", specialty: "Festival", rate: 0, bio: "Street festivals, fairs and cultural events." },
];

export const PHOTOS = [
  { id: 1, title: "First look, Sector 17", category: "Wedding", by: "p1", ratio: "4/5" },
  { id: 2, title: "Sangeet dance floor", category: "Wedding", by: "p1", ratio: "1/1" },
  { id: 3, title: "Window light portrait", category: "Portrait", by: "p2", ratio: "3/4" },
  { id: 4, title: "Three generations", category: "Portrait", by: "p2", ratio: "4/3" },
  { id: 5, title: "Encore, front row", category: "Concert", by: "p3", ratio: "3/2" },
  { id: 6, title: "Drummer in blue haze", category: "Concert", by: "p3", ratio: "4/5" },
  { id: 7, title: "Cake and candles", category: "Birthday", by: "p4", ratio: "1/1" },
  { id: 8, title: "Balloon chaos", category: "Birthday", by: "p4", ratio: "3/4" },
  { id: 9, title: "Keynote, main hall", category: "Corporate", by: "p5", ratio: "3/2" },
  { id: 10, title: "Team offsite group shot", category: "Corporate", by: "p5", ratio: "4/3" },
  { id: 11, title: "Baisakhi procession", category: "Festival", by: "p6", ratio: "4/5" },
  { id: 12, title: "Lantern night", category: "Festival", by: "p6", ratio: "1/1" },
  { id: 13, title: "Haldi ceremony", category: "Wedding", by: "p1", ratio: "3/2" },
  { id: 14, title: "Studio headshot", category: "Portrait", by: "p2", ratio: "4/5" },
];

export const PACKAGES = [
  {
    id: "basic", name: "Basic", price: 8000, tagline: "Small events, a few hours",
    features: { hours: "2 hours", photographers: "1", edited: "50 photos", delivery: "10 days", gallery: "Online gallery", album: false, video: false, raw: false, second: false },
  },
  {
    id: "standard", name: "Standard", price: 18000, tagline: "Most birthdays and parties", popular: true,
    features: { hours: "5 hours", photographers: "1", edited: "150 photos", delivery: "7 days", gallery: "Online gallery", album: "20-page album", video: false, raw: false, second: false },
  },
  {
    id: "premium", name: "Premium", price: 35000, tagline: "Weddings and large events",
    features: { hours: "10 hours", photographers: "2", edited: "400 photos", delivery: "5 days", gallery: "Online gallery", album: "40-page album", video: "3-minute highlight reel", raw: true, second: true },
  },
];

export const FEATURE_ROWS = [
  { key: "hours", label: "Coverage" },
  { key: "photographers", label: "Photographers on site" },
  { key: "edited", label: "Edited photos" },
  { key: "delivery", label: "Delivery time" },
  { key: "gallery", label: "Online gallery" },
  { key: "album", label: "Printed album" },
  { key: "video", label: "Highlight video" },
  { key: "raw", label: "Unedited originals" },
  { key: "second", label: "Second shooter" },
];

export const ADVANCE_PERCENT = 30;

export const BLOCKED = {
  // dates a photographer is already busy (YYYY-MM-DD)
  p1: ["2026-11-21", "2026-11-22", "2026-11-28", "2026-12-05"],
  p2: ["2026-11-20", "2026-12-01"],
  p3: ["2026-11-27", "2026-12-12"],
  p4: ["2026-11-29"],
  p5: ["2026-11-24", "2026-11-25"],
  p6: ["2026-12-03"],
};

export const formatINR = (n) => "₹" + Number(n).toLocaleString("en-IN");

export const SEED_BOOKINGS = [
  {
    id: "BK-1042", name: "Harpreet Singh", phone: "9876543210", eventType: "Wedding", venue: "Grand Palace, Ludhiana",
    date: "2026-11-28", photographerId: "p1", packageId: "premium", total: 35000, notes: "",
    payments: [{ id: "pay-1", label: "Advance", amount: 10500, method: "UPI", date: "2026-11-02" }],
  },
  {
    id: "BK-1051", name: "Neha Verma", phone: "9812345678", eventType: "Birthday", venue: "Rose Garden Cafe, Jalandhar",
    date: "2026-11-29", photographerId: "p4", packageId: "standard", total: 18000, notes: "",
    payments: [
      { id: "pay-2", label: "Advance", amount: 5400, method: "Card", date: "2026-11-05" },
      { id: "pay-3", label: "Balance", amount: 12600, method: "Card", date: "2026-11-10" },
    ],
  },
  {
    id: "BK-1063", name: "Rohan Mehta", phone: "9988776655", eventType: "Corporate", venue: "Hotel Hyatt, Chandigarh",
    date: "2026-11-25", photographerId: "p5", packageId: "basic", total: 8000, notes: "", payments: [],
  },
];
